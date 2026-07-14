# Scoring API models

from enum import Enum
from pydantic import BaseModel, Field

from app.models.questionnaire import QuestionnaireCreate
from app.models.transaction import StatementProfile


class Verdict(str, Enum):
    buy = "buy"
    rent = "rent"
    marginal = "marginal"


class DebtTenureClass(str, Enum):
    none = "none"
    short = "short"
    medium = "medium"
    long = "long"


class RecommendationStrength(str, Enum):
    low = "low"
    moderate = "moderate"
    moderate_high = "moderate-high"
    high = "high"


class IncomeCheck(str, Enum):
    # Statement check against declared income

    not_checked = "not_checked"
    corroborated = "corroborated"
    below_declared = "below_declared"
    above_declared = "above_declared"


class FactorScores(BaseModel):
    # Scores use 0 to 100

    disposable_income: float = Field(..., ge=0, le=100)
    time_horizon: float = Field(..., ge=0, le=100)
    job_city_stability: float = Field(..., ge=0, le=100)
    risk_appetite: float = Field(..., ge=0, le=100)


class BondFigures(BaseModel):
    # Bond estimate

    principal: float
    deposit: float
    annual_rate: float
    term_years: int
    monthly_payment: float


class ScoreRequest(BaseModel):
    session_id: str


class ScoringResult(BaseModel):
    # Numeric verdict only

    session_id: str
    verdict: Verdict
    composite_score: float = Field(..., ge=0, le=100)
    recommendation_strength: RecommendationStrength
    # True when affordability, not the composite alone, decided the verdict
    affordability_gated: bool = False
    factor_scores: FactorScores
    bond: BondFigures
    maintenance_provision: float
    total_monthly_debt: float
    # Current housing cost and target rent, shown for comparison
    current_housing_cost: float
    target_rent: float
    declared_living_expenses: float
    # Declared living plus material undeclared outflow
    effective_living_expenses: float
    # Declared monthly outflow
    declared_outflow: float
    # Reliable statement outflow, excluding savings transfers
    observed_outflow: float | None = None
    # Material undeclared outflow added to living expenses
    unexplained_outflow: float = 0.0
    statement_adjusted_expenses: bool = False
    # Income check only reports statement evidence
    declared_income: float
    observed_income: float | None = None
    income_check: IncomeCheck = IncomeCheck.not_checked
    buy_money_left: float
    rent_money_left: float
    money_left_difference: float
    weighted_debt_tenure_months: float | None = None
    debt_tenure_classification: DebtTenureClass
    has_ongoing_debt: bool
    statement_monthly_debt: float | None = None
    # True when the statement debt figure was used
    debt_from_statement: bool = False
    statement_debt_discrepancy: bool = False


class ExplainRequest(BaseModel):
    session_id: str


class ExplanationContent(BaseModel):
    # Structured copy for the result page

    title: str
    summary: str
    key_reasons: list[str] = Field(default_factory=list)
    next_step: str | None = None


class ExplanationResponse(BaseModel):
    # generated is false when fallback copy was used
    session_id: str
    generated: bool
    explanation: ExplanationContent
    provider: str | None = None


class ResultsResponse(BaseModel):
    # Result page data; raw transactions stay private

    session_id: str
    questionnaire: QuestionnaireCreate
    scoring: ScoringResult | None = None
    explanation: ExplanationContent | None = None
    statement_profile: StatementProfile | None = None
