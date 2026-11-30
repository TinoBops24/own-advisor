# Session persistence

import logging
import uuid
from collections import Counter
from datetime import date
from statistics import median

from sqlalchemy import delete, text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import SESSION_TTL_HOURS
from app.db.session import DebtRow, ScoringRow, SessionRow, TransactionRow
from app.models.questionnaire import (
    DebtEntry,
    DebtType,
    EmploymentType,
    LivingArrangement,
    PropertyType,
    QuestionnaireCreate,
    RateRiseResponse,
)
from app.models.scoring import ScoringResult
from app.models.transaction import Category, ClassifiedTransaction, SourceTier
from app.services import decision_engine
from app.services.classifier import normalise
from app.services.dates import parse_statement_dates
from app.services.statement_profile import build_profile

logger = logging.getLogger(__name__)


def purge_expired(db: Session) -> None:
    # Sweep only while the database is already in use
    # Child rows cascade
    try:
        db.execute(
            text(
                "DELETE FROM sessions "
                "WHERE created_at < (now() AT TIME ZONE 'utc') - make_interval(hours => :hours)"
            ),
            {"hours": SESSION_TTL_HOURS},
        )
        db.commit()
    except OperationalError:
        # Let the app-wide handler return the clean 503
        raise
    except SQLAlchemyError:
        # Retention is best effort; do not fail an assessment over it
        db.rollback()
        logger.warning("session purge failed", exc_info=True)


def create(db: Session, payload: QuestionnaireCreate) -> SessionRow:
    purge_expired(db)
    row = SessionRow(
        income=payload.net_monthly_income,
        savings=payload.liquid_savings,
        purchase_price=payload.purchase_price,
        monthly_living_expenses=payload.monthly_living_expenses,
        current_housing_cost=payload.current_housing_cost,
        living_arrangement=payload.living_arrangement.value,
        location=payload.location,
        employment_type=payload.employment_type.value,
        time_horizon=payload.time_horizon_years,
        max_rent_utilities=payload.max_rent_utilities,
        rate_rise_response=payload.rate_rise_response.value,
        gross_income=payload.gross_monthly_income,
        first_time_buyer=payload.first_time_buyer,
        property_type=payload.property_type.value if payload.property_type else None,
        monthly_levy=payload.monthly_levy,
        monthly_rates=payload.monthly_rates,
    )
    db.add(row)
    db.flush()
    for debt in payload.debts:
        db.add(
            DebtRow(
                session_id=row.id,
                debt_type=debt.debt_type.value,
                monthly_repayment=debt.monthly_repayment,
                remaining_months=debt.remaining_months,
                ongoing=debt.ongoing,
            )
        )
    db.commit()
    db.refresh(row)
    return row


def get(db: Session, session_id: str) -> SessionRow | None:
    try:
        uuid.UUID(session_id)
    except ValueError:
        return None
    return db.get(SessionRow, session_id)


def _employment(row: SessionRow) -> EmploymentType:
    # Sessions from before the questionnaire update only have the yes/no stability answer
    if row.employment_type:
        return EmploymentType(row.employment_type)
    return EmploymentType.permanent if row.job_city_stability else EmploymentType.contract


def _rate_rise(row: SessionRow) -> RateRiseResponse:
    # Older sessions answered on a 1-5 comfort scale
    if row.rate_rise_response:
        return RateRiseResponse(row.rate_rise_response)
    appetite = row.risk_appetite or 3
    if appetite >= 4:
        return RateRiseResponse.cover
    return RateRiseResponse.cut_back if appetite >= 2 else RateRiseResponse.struggle


def questionnaire_from_row(db: Session, row: SessionRow) -> QuestionnaireCreate:
    debts = db.query(DebtRow).filter(DebtRow.session_id == row.id).all()
    return QuestionnaireCreate(
        net_monthly_income=float(row.income),
        living_arrangement=LivingArrangement(row.living_arrangement),
        current_housing_cost=float(row.current_housing_cost or 0),
        liquid_savings=float(row.savings),
        purchase_price=float(row.purchase_price),
        monthly_living_expenses=float(row.monthly_living_expenses),
        debts=[
            DebtEntry(
                debt_type=DebtType(debt.debt_type),
                monthly_repayment=float(debt.monthly_repayment),
                remaining_months=debt.remaining_months,
                ongoing=bool(debt.ongoing),
            )
            for debt in debts
        ],
        location=row.location,
        employment_type=_employment(row),
        time_horizon_years=float(row.time_horizon),
        max_rent_utilities=float(row.max_rent_utilities) if row.max_rent_utilities is not None else None,
        rate_rise_response=_rate_rise(row),
        gross_monthly_income=float(row.gross_income) if row.gross_income is not None else None,
        first_time_buyer=row.first_time_buyer,
        property_type=PropertyType(row.property_type) if row.property_type else None,
        monthly_levy=float(row.monthly_levy or 0),
        monthly_rates=float(row.monthly_rates) if row.monthly_rates is not None else None,
    )


def save_statement_period(
    db: Session, session_id: str, start: date | None, end: date | None
) -> None:
    db.query(SessionRow).filter(SessionRow.id == session_id).update(
        {"statement_period_start": start, "statement_period_end": end}
    )
    db.commit()


def replace_transactions(
    db: Session,
    session_id: str,
    transactions: list[ClassifiedTransaction],
    default_year: int | None = None,
) -> None:
    db.execute(delete(TransactionRow).where(TransactionRow.session_id == session_id))
    # Parse dates together so year-less rows can inherit a year
    dates = parse_statement_dates([txn.date for txn in transactions], default_year)
    for txn, txn_date in zip(transactions, dates):
        db.add(
            TransactionRow(
                session_id=session_id,
                description=txn.description[:400],
                amount=txn.amount,
                txn_date=txn_date,
                is_credit=txn.is_credit,
                category=txn.category.value,
                confidence=txn.confidence,
                source_tier=txn.source_tier.value,
            )
        )
    db.commit()


def list_transactions(db: Session, session_id: str) -> list[ClassifiedTransaction]:
    rows = db.query(TransactionRow).filter(TransactionRow.session_id == session_id).all()
    return [
        ClassifiedTransaction(
            description=row.description,
            amount=float(row.amount),
            date=row.txn_date.isoformat() if row.txn_date is not None else None,
            is_credit=bool(row.is_credit),
            category=Category(row.category),
            confidence=float(row.confidence),
            source_tier=SourceTier(row.source_tier),
        )
        for row in rows
    ]


def _transfer_key(txn: ClassifiedTransaction) -> tuple[str, float, str] | None:
    if txn.date is None:
        return None
    return normalise(txn.description), abs(txn.amount), txn.date


def drop_internal_transfers(
    transactions: list[ClassifiedTransaction],
) -> list[ClassifiedTransaction]:
    # Match same-day credit/debit pairs
    # Keeps internal transfers out of income and spend
    credits: Counter = Counter()
    debits: Counter = Counter()
    for txn in transactions:
        key = _transfer_key(txn)
        if key is not None:
            (credits if txn.is_credit else debits)[key] += 1

    paired = {key: min(credits[key], debits[key]) for key in credits.keys() & debits.keys()}
    if not paired:
        return transactions

    # Keep extra unmatched rows
    unpaired_credits = dict(paired)
    unpaired_debits = dict(paired)
    kept: list[ClassifiedTransaction] = []
    for txn in transactions:
        key = _transfer_key(txn)
        outstanding = unpaired_credits if txn.is_credit else unpaired_debits
        if key is not None and outstanding.get(key, 0) > 0:
            outstanding[key] -= 1
            continue
        kept.append(txn)
    return kept


def statement_monthly_debt(transactions: list[ClassifiedTransaction]) -> float | None:
    # Count each recurring debt debit order once
    groups: dict[str, list[float]] = {}
    for txn in drop_internal_transfers(transactions):
        if txn.category is Category.debt_servicing and not txn.is_credit:
            groups.setdefault(normalise(txn.description), []).append(abs(txn.amount))
    if not groups:
        return None
    return sum(median(amounts) for amounts in groups.values())


def profile_for_session(
    db: Session, row: SessionRow, transactions: list[ClassifiedTransaction]
):
    return build_profile(
        drop_internal_transfers(transactions),
        row.statement_period_start,
        row.statement_period_end,
    )


def compute_for_session(db: Session, row: SessionRow) -> ScoringResult:
    # Recompute the same score
    questionnaire = questionnaire_from_row(db, row)
    transactions = list_transactions(db, str(row.id))
    return decision_engine.compute_score(
        str(row.id),
        questionnaire,
        statement_monthly_debt(transactions),
        profile_for_session(db, row, transactions),
    )


def save_scoring(db: Session, result: ScoringResult) -> None:
    db.execute(delete(ScoringRow).where(ScoringRow.session_id == result.session_id))
    db.add(
        ScoringRow(
            session_id=result.session_id,
            verdict=result.verdict.value,
            composite_score=result.composite_score,
            factor_scores=result.factor_scores.model_dump_json(),
        )
    )
    db.commit()


def has_scoring(db: Session, session_id: str) -> bool:
    return (
        db.query(ScoringRow.id).filter(ScoringRow.session_id == session_id).first() is not None
    )
