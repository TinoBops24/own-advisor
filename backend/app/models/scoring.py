# Scoring API models.

from enum import Enum

from pydantic import BaseModel, Field

from app.models.questionnaire import QuestionnaireCreate
from app.models.transaction import Category, ClassifiedTransaction


class Verdict(str, Enum):
    buy = "buy"
    rent = "rent"
    marginal = "marginal"


class ConfidenceBand(str, Enum):
    # Distance from the 50 midpoint.
    low = "low"
    moderate = "moderate"
    moderate_high = "moderate-high"
    high = "high"


class FactorScores(BaseModel):
    # Scores use 0 to 100.

    income_stability: float = Field(..., ge=0, le=100)
    time_horizon: float = Field(..., ge=0, le=100)
    savings_capacity: float = Field(..., ge=0, le=100)
    debt_ratio: float = Field(..., ge=0, le=100)
    risk_appetite: float = Field(..., ge=0, le=100)


class BondFigures(BaseModel):
    # Bond estimate.

    principal: float
    deposit: float
    annual_rate: float
    term_years: int
    monthly_payment: float


class ScoreRequest(BaseModel):
    session_id: str


class ScoringResult(BaseModel):
    # Numeric verdict only.

    session_id: str
    verdict: Verdict
    composite_score: float = Field(..., ge=0, le=100)
    affordability_score: float = Field(
        ..., ge=0, le=100, description="Income share left after debt service"
    )
    confidence_band: ConfidenceBand
    factor_scores: FactorScores
    bond: BondFigures
    monthly_debt_service: float
    debt_service_ratio: float
    rent_vs_bond_gap: float = Field(
        ..., description="Monthly bond payment minus the rent the user is willing to pay"
    )


class ExplainRequest(BaseModel):
    session_id: str


class ExplanationResponse(BaseModel):
    # False when LLM is off.

    session_id: str
    generated: bool
    explanation: str
    provider: str | None = None


class ResultsResponse(BaseModel):
    # Result page data.

    session_id: str
    questionnaire: QuestionnaireCreate
    scoring: ScoringResult | None = None
    explanation: str | None = None
    transactions: list[ClassifiedTransaction] | None = None
    totals_by_category: dict[Category, float] | None = None
