# Session persistence.

import uuid

from sqlalchemy import delete
from sqlalchemy.orm import Session

from app.db.session import ScoringRow, SessionRow, TransactionRow
from app.models.questionnaire import QuestionnaireCreate
from app.models.scoring import ScoringResult
from app.models.transaction import Category, ClassifiedTransaction, SourceTier
from app.services import decision_engine


def create(db: Session, payload: QuestionnaireCreate) -> SessionRow:
    row = SessionRow(
        income=payload.gross_monthly_income,
        savings=payload.liquid_savings,
        purchase_price=payload.purchase_price,
        monthly_living_expenses=payload.monthly_living_expenses,
        existing_debt_repayment=payload.existing_debt_repayment,
        location=payload.location,
        job_city_stability=payload.job_city_stability,
        time_horizon=payload.time_horizon_years,
        max_rent_utilities=payload.max_rent_utilities,
        maintenance_buffer=payload.maintenance_buffer,
        risk_appetite=payload.risk_appetite,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def get(db: Session, session_id: str) -> SessionRow | None:
    try:
        uuid.UUID(session_id)
    except ValueError:
        return None
    return db.get(SessionRow, session_id)


def questionnaire_from_row(row: SessionRow) -> QuestionnaireCreate:
    return QuestionnaireCreate(
        gross_monthly_income=float(row.income),
        liquid_savings=float(row.savings),
        purchase_price=float(row.purchase_price),
        monthly_living_expenses=float(row.monthly_living_expenses),
        existing_debt_repayment=float(row.existing_debt_repayment),
        location=row.location,
        job_city_stability=int(row.job_city_stability),
        time_horizon_years=float(row.time_horizon),
        max_rent_utilities=float(row.max_rent_utilities),
        maintenance_buffer=bool(row.maintenance_buffer),
        risk_appetite=int(row.risk_appetite),
    )


def replace_transactions(
    db: Session, session_id: str, transactions: list[ClassifiedTransaction]
) -> None:
    db.execute(delete(TransactionRow).where(TransactionRow.session_id == session_id))
    for txn in transactions:
        db.add(
            TransactionRow(
                session_id=session_id,
                description=txn.description[:400],
                amount=txn.amount,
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
            category=Category(row.category),
            confidence=float(row.confidence),
            source_tier=SourceTier(row.source_tier),
        )
        for row in rows
    ]


def observed_monthly_debt(transactions: list[ClassifiedTransaction]) -> float | None:
    # Debt total from statements.
    total = sum(abs(t.amount) for t in transactions if t.category is Category.debt_servicing)
    return total or None


def compute_for_session(db: Session, row: SessionRow) -> ScoringResult:
    # Recompute the same score.
    questionnaire = questionnaire_from_row(row)
    transactions = list_transactions(db, str(row.id))
    return decision_engine.compute_score(
        str(row.id), questionnaire, observed_monthly_debt(transactions)
    )


def save_scoring(db: Session, result: ScoringResult) -> None:
    db.execute(delete(ScoringRow).where(ScoringRow.session_id == result.session_id))
    db.add(
        ScoringRow(
            session_id=result.session_id,
            verdict=result.verdict.value,
            composite_score=result.composite_score,
            confidence_band=result.confidence_band.value,
            factor_scores=result.factor_scores.model_dump_json(),
        )
    )
    db.commit()


def has_scoring(db: Session, session_id: str) -> bool:
    return (
        db.query(ScoringRow.id).filter(ScoringRow.session_id == session_id).first() is not None
    )
