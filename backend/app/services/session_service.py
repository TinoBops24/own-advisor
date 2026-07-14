# Session persistence.

import logging
import uuid
from datetime import date
from statistics import median

from sqlalchemy import delete, text
from sqlalchemy.exc import OperationalError, SQLAlchemyError
from sqlalchemy.orm import Session

from app.config import SESSION_TTL_HOURS
from app.db.session import DebtRow, ScoringRow, SessionRow, TransactionRow
from app.models.questionnaire import DebtEntry, DebtType, LivingArrangement, QuestionnaireCreate
from app.models.scoring import ScoringResult
from app.models.transaction import Category, ClassifiedTransaction, SourceTier
from app.services import decision_engine
from app.services.classifier import normalise
from app.services.dates import parse_statement_dates
from app.services.statement_profile import build_profile

logger = logging.getLogger(__name__)


def purge_expired(db: Session) -> None:
    # Swept when a new assessment starts, not on a timer. A timer would query a
    # serverless database that is meant to be asleep, keeping it awake and
    # burning compute; this only runs when the database is already in use.
    # Child rows cascade.
    try:
        db.execute(
            text(
                "DELETE FROM sessions "
                "WHERE created_at < DATEADD(HOUR, -:hours, SYSUTCDATETIME())"
            ),
            {"hours": SESSION_TTL_HOURS},
        )
        db.commit()
    except OperationalError:
        # The database itself is unreachable. That is not a retention problem,
        # and the app-wide handler turns it into a clean 503, so let it through
        # rather than logging it here as a purge failure.
        raise
    except SQLAlchemyError:
        # Retention is best-effort: never fail a user's assessment over it.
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
        job_city_stability=payload.job_city_stability,
        time_horizon=payload.time_horizon_years,
        max_rent_utilities=payload.max_rent_utilities,
        risk_appetite=payload.risk_appetite,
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
        job_city_stability=bool(row.job_city_stability),
        time_horizon_years=float(row.time_horizon),
        max_rent_utilities=float(row.max_rent_utilities),
        risk_appetite=int(row.risk_appetite),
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
    # Raw statement dates are parsed as one batch so year-less dates can
    # inherit their year from the rows around them, falling back to the year
    # the statement header stated.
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


def statement_monthly_debt(transactions: list[ClassifiedTransaction]) -> float | None:
    # Invented rule, see README. A statement can cover several months, so each
    # distinct debt debit order counts once at its median amount, not summed
    # across every month it appears in.
    groups: dict[str, list[float]] = {}
    for txn in transactions:
        if txn.category is Category.debt_servicing and not txn.is_credit:
            groups.setdefault(normalise(txn.description), []).append(abs(txn.amount))
    if not groups:
        return None
    return sum(median(amounts) for amounts in groups.values())


def profile_for_session(
    db: Session, row: SessionRow, transactions: list[ClassifiedTransaction]
):
    return build_profile(transactions, row.statement_period_start, row.statement_period_end)


def compute_for_session(db: Session, row: SessionRow) -> ScoringResult:
    # Recompute the same score.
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
