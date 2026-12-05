# Scoring API models

from enum import Enum
from typing import Literal

from pydantic import BaseModel, Field

from app.config import (
    HOUSE_PRICE_GROWTH,
    INVESTMENT_RETURN,
    OWNER_COST_GROWTH,
    RENT_GROWTH,
    SAVINGS_PLAN_MAX_MONTHS,
    SAVINGS_REAL_RETURN,
    SAVINGS_SUGGESTED_SHARE,
    SELLING_COSTS_SHARE,
)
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
    employment: float = Field(..., ge=0, le=100)
    rate_rise_comfort: float = Field(..., ge=0, le=100)


class BondFigures(BaseModel):
    # Bond estimate

    principal: float
    deposit: float
    annual_rate: float
    term_years: int
    monthly_payment: float


class UpfrontCosts(BaseModel):
    # Once-off buying costs, paid from savings before the deposit
    # Attorney fees follow the LSSA guideline and include VAT; attorneys may charge differently

    transfer_duty: float
    transfer_attorney_fee: float
    bond_attorney_fee: float
    # FICA checks and sundries on both instructions, including VAT
    attorney_disbursements: float
    # Transfer and bond registration, including lodgement
    deeds_office_fees: float
    bank_initiation_fee: float
    total: float


class OwnershipCosts(BaseModel):
    # Monthly cost of owning

    bond_repayment: float
    bank_service_fee: float
    levy: float
    rates: float
    # True when the rates were not given and a rough share of the price was used
    rates_estimated: bool
    maintenance: float
    total: float


class BondAffordability(BaseModel):
    # Repayment against gross income; None when gross income was not given

    share_of_gross: float | None = None
    limit_share: float
    likely_approval: bool | None = None


class RateStress(BaseModel):
    # Repayment if prime rose by the stress margin

    annual_rate: float
    monthly_payment: float
    increase: float


class WealthProjection(BaseModel):
    # Index is years from now; buy is equity after selling costs, rent is invested savings

    buy: list[float]
    rent: list[float]
    break_even_year: int | None = None
    # The assumptions behind the lines, so the page describes exactly what was used
    house_price_growth: float = HOUSE_PRICE_GROWTH
    rent_growth: float = RENT_GROWTH
    owner_cost_growth: float = OWNER_COST_GROWTH
    investment_return: float = INVESTMENT_RETURN
    selling_costs_share: float = SELLING_COSTS_SHARE


class SavingsPlan(BaseModel):
    # How long saving takes to make buying fit; only set when it doesn't fit yet
    # "Fits" means the once-off costs are covered, the monthly costs fit, and the
    # repayment is within what banks usually allow; the other factors may still favour renting

    # Savings needed; None when no amount of saving makes this home fit
    target_savings: float | None
    current_savings: float
    # Left each month after living costs, debt and current housing
    monthly_spare: float
    real_return: float = SAVINGS_REAL_RETURN
    suggested_share: float = SAVINGS_SUGGESTED_SHARE
    max_months: int = SAVINGS_PLAN_MAX_MONTHS
    # At the suggested share; None when it takes longer than max_months or can't be saved
    suggested_months: int | None = None


class ScoreRequest(BaseModel):
    session_id: str


class ScoringResult(BaseModel):
    # Numeric verdict only

    session_id: str
    verdict: Verdict
    composite_score: float = Field(..., ge=0, le=100)
    recommendation_strength: RecommendationStrength
    # True when affordability decided the verdict
    affordability_gated: bool = False
    factor_scores: FactorScores
    bond: BondFigures
    maintenance_provision: float
    total_monthly_debt: float
    # Current housing cost and target rent, shown for comparison
    current_housing_cost: float
    target_rent: float
    # True when the rent was not given and a rough yield on the price was used
    rent_estimated: bool = False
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
    # Finance model
    upfront_costs: UpfrontCosts | None = None
    # Once-off costs the savings do not cover; buying is not possible yet when above zero
    cash_shortfall: float = 0.0
    ownership_costs: OwnershipCosts | None = None
    bond_affordability: BondAffordability | None = None
    rate_stress: RateStress | None = None
    # None when first-time-buyer status or gross income was not given
    first_home_finance_eligible: bool | None = None
    projection: WealthProjection | None = None
    # True when buying pulls ahead within the planned stay
    pays_off_within_stay: bool = False
    savings_plan: SavingsPlan | None = None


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


class AskTurn(BaseModel):
    # One earlier message in the results chat, sent back for context
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class AskRequest(BaseModel):
    session_id: str
    question: str = Field(min_length=1, max_length=500)
    history: list[AskTurn] = Field(default_factory=list, max_length=6)


class AskWorkingRow(BaseModel):
    # A line of shown working, e.g. ("Living costs", "− R 22 000")
    label: str
    value: str
    total: bool = False


# Result-page sections an answer can point back to
AskSource = Literal["verdict", "checks", "dayone", "monthly", "payoff", "rates", "loan", "factors"]


class AskAnswer(BaseModel):
    text: str
    working: list[AskWorkingRow] = Field(default_factory=list)
    sources: list[AskSource] = Field(default_factory=list)


class AskResponse(BaseModel):
    # generated is false when the app's own answer was used
    session_id: str
    generated: bool
    answer: AskAnswer
    provider: str | None = None


class ResultsResponse(BaseModel):
    # Result page data; raw transactions stay private

    session_id: str
    questionnaire: QuestionnaireCreate
    scoring: ScoringResult | None = None
    explanation: ExplanationContent | None = None
    statement_profile: StatementProfile | None = None
