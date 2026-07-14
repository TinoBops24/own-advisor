# Scoring API models.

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


class FactorScores(BaseModel):
    # Scores use 0 to 100.

    disposable_income: float = Field(..., ge=0, le=100)
    time_horizon: float = Field(..., ge=0, le=100)
    job_city_stability: float = Field(..., ge=0, le=100)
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
    recommendation_strength: RecommendationStrength
    # True when affordability figures (weak disposable income and/or a
    # materially cheaper rent), not the composite alone, decided the verdict.
    affordability_gated: bool = False
    factor_scores: FactorScores
    bond: BondFigures
    maintenance_provision: float
    total_monthly_debt: float
    # What housing costs today, and what the user said they would pay to rent.
    # Shown so they can see how much the monthly commitment changes. The
    # current cost never enters the cash flow: buying and renting replace it.
    current_housing_cost: float
    target_rent: float
    declared_living_expenses: float
    # Declared living expenses plus any money the statement shows leaving the
    # account that was never declared. This figure feeds the cash-flow maths.
    effective_living_expenses: float
    # What the user said leaves each month: living + debt + current housing.
    declared_outflow: float
    # What the statement shows actually leaving each month, excluding savings
    # transfers. Set only when the statement was reliable enough to be used.
    observed_outflow: float | None = None
    # Money out that exceeded what was declared by a material margin, and was
    # therefore added to living expenses.
    unexplained_outflow: float = 0.0
    statement_adjusted_expenses: bool = False
    buy_money_left: float
    rent_money_left: float
    money_left_difference: float
    weighted_debt_tenure_months: float | None = None
    debt_tenure_classification: DebtTenureClass
    has_ongoing_debt: bool
    statement_monthly_debt: float | None = None
    # True when the statement's debt figure beat the declared one and was used.
    debt_from_statement: bool = False
    statement_debt_discrepancy: bool = False


class ExplainRequest(BaseModel):
    session_id: str


class ExplanationContent(BaseModel):
    # Structured so the page can render a heading, a summary and a list rather
    # than parsing prose. The deterministic result never depends on this.

    title: str
    summary: str
    key_reasons: list[str] = Field(default_factory=list)
    next_step: str | None = None


class ExplanationResponse(BaseModel):
    # generated is False when the LLM was unavailable and the exact fallback
    # copy was used instead. The content is useful either way.
    session_id: str
    generated: bool
    explanation: ExplanationContent
    provider: str | None = None


class ResultsResponse(BaseModel):
    # Result page data. Individual transactions are not returned: they are only
    # an input to the statement profile, never shown to the user.

    session_id: str
    questionnaire: QuestionnaireCreate
    scoring: ScoringResult | None = None
    explanation: ExplanationContent | None = None
    statement_profile: StatementProfile | None = None
