# Decision engine.
# LLM only explains output.

from app.config import BUY_THRESHOLD, RENT_THRESHOLD, WEIGHTS, settings
from app.models.questionnaire import QuestionnaireCreate
from app.models.scoring import (
    BondFigures,
    DebtTenureClass,
    FactorScores,
    RecommendationStrength,
    ScoringResult,
    Verdict,
)
from app.models.transaction import StatementProfile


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


AFFORDABILITY_GATE_SCORE = 40.0
MATERIAL_RENT_ADVANTAGE_SHARE = 0.10

# Invented threshold, see README. Money out has to exceed what was declared by
# this share before it moves the verdict, so normal month-to-month variation
# cannot.
MATERIALITY_SHARE = 0.15


def _clamp_score(value: float) -> float:
    return max(0.0, min(100.0, value))


def _time_horizon_score(years: float) -> float:
    if years < 3:
        return 0.0
    if years < 6:
        return 50.0
    return 100.0


def _recommendation_strength(composite: float) -> RecommendationStrength:
    # Strength is score distance from the neutral midpoint, not statistical confidence.
    distance = abs(composite - 50.0)
    if distance <= 5:
        return RecommendationStrength.low
    if distance <= 15:
        return RecommendationStrength.moderate
    if distance <= 25:
        return RecommendationStrength.moderate_high
    return RecommendationStrength.high


def _debt_tenure(questionnaire: QuestionnaireCreate) -> tuple[float | None, DebtTenureClass, bool]:
    fixed = [debt for debt in questionnaire.debts if not debt.ongoing]
    has_ongoing = any(debt.ongoing for debt in questionnaire.debts)
    fixed_repayments = sum(debt.monthly_repayment for debt in fixed)
    if fixed_repayments == 0:
        return None, DebtTenureClass.none, has_ongoing

    weighted_months = sum(
        debt.monthly_repayment * (debt.remaining_months or 0) for debt in fixed
    ) / fixed_repayments
    if weighted_months <= 12:
        classification = DebtTenureClass.short
    elif weighted_months <= 60:
        classification = DebtTenureClass.medium
    else:
        classification = DebtTenureClass.long
    return weighted_months, classification, has_ongoing


def _reconcile_outflow(
    questionnaire: QuestionnaireCreate,
    monthly_debt: float,
    profile: StatementProfile | None,
) -> tuple[float, float, float | None, float]:
    # Invented rule, see README. Rather than ask what the money was spent on,
    # which real statements rarely reveal, ask whether the money leaving the
    # account matches what the user said they spend.
    #
    #   declared out = living + debt + current housing
    #   observed out = every debit except savings transfers
    #   gap          = observed - declared
    #
    # Current housing sits on the declared side so rent paid in cash or by
    # transfer cancels out instead of being charged again against the bond.
    # Debt uses the effective figure already raised by the statement, so an
    # under-declared debt order is not counted twice. A positive gap is money
    # leaving the account that was never declared, so it is added to living
    # expenses: understating spending cannot flatter the verdict.
    declared_living = questionnaire.monthly_living_expenses
    declared_outflow = declared_living + monthly_debt + questionnaire.current_housing_cost

    observed_outflow = (
        profile.typical_total_outflow
        if profile is not None and profile.reliable
        else None
    )
    if observed_outflow is None:
        return declared_living, declared_outflow, None, 0.0

    gap = observed_outflow - declared_outflow
    # Ordinary month-to-month variation must not move a verdict, so only a
    # material gap counts.
    if gap <= MATERIALITY_SHARE * declared_outflow:
        return declared_living, declared_outflow, observed_outflow, 0.0

    return declared_living + gap, declared_outflow, observed_outflow, gap


def compute_score(
    session_id: str,
    questionnaire: QuestionnaireCreate,
    statement_monthly_debt: float | None = None,
    statement_profile: StatementProfile | None = None,
) -> ScoringResult:
    deposit = min(questionnaire.liquid_savings, questionnaire.purchase_price)
    payment = monthly_bond_payment(questionnaire.purchase_price, deposit)
    maintenance = questionnaire.purchase_price * 0.01 / 12
    declared_debt = sum(debt.monthly_repayment for debt in questionnaire.debts)
    # Invented rule, see README. The higher of declared and statement-observed
    # monthly debt feeds affordability, so under-declaring cannot flatter the verdict.
    monthly_debt = max(declared_debt, statement_monthly_debt or 0.0)

    declared_living = questionnaire.monthly_living_expenses
    (
        effective_living,
        declared_outflow,
        observed_outflow,
        unexplained_outflow,
    ) = _reconcile_outflow(questionnaire, monthly_debt, statement_profile)
    statement_adjusted_expenses = effective_living > declared_living

    base_cash = (
        questionnaire.net_monthly_income
        - effective_living
        - monthly_debt
    )
    buy_money_left = base_cash - payment - maintenance
    rent_money_left = base_cash - questionnaire.max_rent_utilities
    weighted_tenure, tenure_class, has_ongoing = _debt_tenure(questionnaire)

    factors = FactorScores(
        disposable_income=_clamp_score(
            buy_money_left / questionnaire.net_monthly_income * 100
        ),
        time_horizon=_time_horizon_score(questionnaire.time_horizon_years),
        job_city_stability=100.0 if questionnaire.job_city_stability else 0.0,
        risk_appetite=(questionnaire.risk_appetite - 1) / 4 * 100,
    )
    composite = round(
        sum(weight * getattr(factors, name) for name, weight in WEIGHTS.items()), 1
    )

    # Invented gate, see README. Affordability cannot be outvoted by the
    # commitment factors: a weak or clearly costlier buy is never "buy".
    weak_affordability = factors.disposable_income < AFFORDABILITY_GATE_SCORE
    material_rent_advantage = (
        rent_money_left - buy_money_left
        > MATERIAL_RENT_ADVANTAGE_SHARE * questionnaire.net_monthly_income
    )
    affordability_gated = False

    if buy_money_left < 0 and rent_money_left < 0:
        verdict = Verdict.marginal
        strength = RecommendationStrength.low
    elif buy_money_left < 0 <= rent_money_left:
        verdict = Verdict.rent
        strength = RecommendationStrength.high
    elif composite > BUY_THRESHOLD and (weak_affordability or material_rent_advantage):
        affordability_gated = True
        if weak_affordability and material_rent_advantage:
            verdict = Verdict.rent
            strength = RecommendationStrength.moderate_high
        else:
            verdict = Verdict.marginal
            strength = RecommendationStrength.low
    elif composite > BUY_THRESHOLD:
        verdict = Verdict.buy
        strength = _recommendation_strength(composite)
    elif composite < RENT_THRESHOLD:
        verdict = Verdict.rent
        strength = _recommendation_strength(composite)
    elif weak_affordability and material_rent_advantage:
        # Same gate signal as above, symmetric for a marginal composite: weak
        # affordability plus a materially cheaper rent is decisive even when
        # the composite itself is not leaning toward buy.
        affordability_gated = True
        verdict = Verdict.rent
        strength = RecommendationStrength.moderate_high
    else:
        verdict = Verdict.marginal
        strength = _recommendation_strength(composite)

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
        recommendation_strength=strength,
        affordability_gated=affordability_gated,
        factor_scores=factors,
        bond=bond,
        maintenance_provision=round(maintenance, 2),
        total_monthly_debt=round(monthly_debt, 2),
        current_housing_cost=round(questionnaire.current_housing_cost, 2),
        target_rent=round(questionnaire.max_rent_utilities, 2),
        declared_living_expenses=round(declared_living, 2),
        effective_living_expenses=round(effective_living, 2),
        declared_outflow=round(declared_outflow, 2),
        observed_outflow=(
            round(observed_outflow, 2) if observed_outflow is not None else None
        ),
        unexplained_outflow=round(unexplained_outflow, 2),
        statement_adjusted_expenses=statement_adjusted_expenses,
        buy_money_left=round(buy_money_left, 2),
        rent_money_left=round(rent_money_left, 2),
        money_left_difference=round(buy_money_left - rent_money_left, 2),
        weighted_debt_tenure_months=(
            round(weighted_tenure, 1) if weighted_tenure is not None else None
        ),
        debt_tenure_classification=tenure_class,
        has_ongoing_debt=has_ongoing,
        statement_monthly_debt=(
            round(statement_monthly_debt, 2) if statement_monthly_debt is not None else None
        ),
        # Which side of the max() above actually supplied the figure. On a tie
        # the declared answer stands, so this is a strict comparison.
        debt_from_statement=(statement_monthly_debt or 0.0) > declared_debt,
        statement_debt_discrepancy=declared_debt == 0 and bool(statement_monthly_debt),
    )
