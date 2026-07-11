# Decision engine.
# LLM only explains output.

from app.config import BUY_THRESHOLD, RENT_THRESHOLD, WEIGHTS, settings
from app.models.questionnaire import QuestionnaireCreate
from app.models.scoring import (
    BondFigures,
    ConfidenceBand,
    FactorScores,
    ScoringResult,
    Verdict,
)


def monthly_bond_payment(
    purchase_price: float,
    deposit: float,
    annual_rate: float | None = None,
    years: int | None = None,
) -> float:
    # Standard bond repayment.
    # Uses configured rate and term.
    if annual_rate is None:
        annual_rate = settings.prime_rate + settings.bond_margin
    if years is None:
        years = settings.bond_term_years
    principal = max(purchase_price - deposit, 0.0)
    if principal == 0.0:
        return 0.0
    r = annual_rate / 12 / 100
    n = years * 12
    return principal * r * (1 + r) ** n / ((1 + r) ** n - 1)


def _scale_1_to_5(value: int) -> float:
    # Scale 1 to 5 into 0 to 100.
    return (value - 1) / 4 * 100


def _confidence_band(composite: float) -> ConfidenceBand:
    # Invented mapping, see README.
    # Band by distance from the 50 midpoint.
    distance = abs(composite - 50.0)
    if distance <= 5:
        return ConfidenceBand.low
    if distance <= 15:
        return ConfidenceBand.moderate
    if distance <= 25:
        return ConfidenceBand.moderate_high
    return ConfidenceBand.high


def compute_score(
    session_id: str,
    questionnaire: QuestionnaireCreate,
    observed_monthly_debt: float | None = None,
) -> ScoringResult:
    # Use the larger debt value.
    deposit = min(questionnaire.liquid_savings, questionnaire.purchase_price)
    payment = monthly_bond_payment(questionnaire.purchase_price, deposit)
    existing_debt = max(questionnaire.existing_debt_repayment, observed_monthly_debt or 0.0)
    debt_service = payment + existing_debt
    ratio = debt_service / questionnaire.gross_monthly_income

    # Score all factors from 0 to 100.
    factors = FactorScores(
        income_stability=_scale_1_to_5(questionnaire.job_city_stability),
        time_horizon=min(questionnaire.time_horizon_years / settings.bond_term_years, 1.0) * 100,
        savings_capacity=min(deposit / questionnaire.purchase_price, 1.0) * 100,
        debt_ratio=max(0.0, 1.0 - ratio) * 100,
        risk_appetite=_scale_1_to_5(questionnaire.risk_appetite),
    )
    composite = round(
        sum(weight * getattr(factors, name) for name, weight in WEIGHTS.items()), 1
    )

    if composite > BUY_THRESHOLD:
        verdict = Verdict.buy
    elif composite < RENT_THRESHOLD:
        verdict = Verdict.rent
    else:
        verdict = Verdict.marginal

    # Invented formula, see README.
    # Income share left after debt service.
    affordability = round(max(0.0, (1.0 - ratio) * 100), 1)

    bond = BondFigures(
        principal=round(questionnaire.purchase_price - deposit, 2),
        deposit=round(deposit, 2),
        annual_rate=settings.prime_rate + settings.bond_margin,
        term_years=settings.bond_term_years,
        monthly_payment=round(payment, 2),
    )
    return ScoringResult(
        session_id=session_id,
        verdict=verdict,
        composite_score=composite,
        affordability_score=affordability,
        confidence_band=_confidence_band(composite),
        factor_scores=factors,
        bond=bond,
        monthly_debt_service=round(debt_service, 2),
        debt_service_ratio=round(ratio, 4),
        rent_vs_bond_gap=round(payment - questionnaire.max_rent_utilities, 2),
    )
