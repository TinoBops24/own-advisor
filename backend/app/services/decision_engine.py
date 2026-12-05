# Decision engine
# LLM only explains output

import logging
import math

from app.config import (
    BANK_REPAYMENT_LIMIT,
    BANK_SERVICE_FEE,
    BUY_THRESHOLD,
    EMPLOYMENT_SCORES,
    FIRST_HOME_FINANCE_INCOME_LIMIT,
    MAINTENANCE_SHARE,
    RATE_RISE_SCORES,
    RATE_STRESS_POINTS,
    RATES_FALLBACK_SHARE,
    RENT_FALLBACK_YIELD,
    RENT_THRESHOLD,
    SAVINGS_PLAN_MAX_MONTHS,
    SAVINGS_REAL_RETURN,
    SAVINGS_SUGGESTED_SHARE,
    WEIGHTS,
    settings,
)
from app.models.questionnaire import QuestionnaireCreate
from app.models.scoring import (
    BondAffordability,
    BondFigures,
    DebtTenureClass,
    FactorScores,
    IncomeCheck,
    OwnershipCosts,
    RateStress,
    RecommendationStrength,
    SavingsPlan,
    ScoringResult,
    Verdict,
    WealthProjection,
)
from app.models.transaction import StatementProfile
from app.services import finance

logger = logging.getLogger(__name__)


def monthly_bond_payment(
    purchase_price: float,
    deposit: float,
    annual_rate: float | None = None,
    years: int | None = None,
) -> float:
    # Standard bond repayment
    # Uses the configured rate and term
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

# Ignore tiny debt-like rows
MATERIAL_DEBT_AMOUNT = 50.0

# Invented threshold
# Ignore normal month-to-month movement in statement outflow
MATERIALITY_SHARE = 0.15

# Income comparison tolerance
INCOME_TOLERANCE_SHARE = 0.15


def _income_check(
    declared_income: float, profile: StatementProfile | None
) -> tuple[float | None, IncomeCheck]:
    # Credits only check the declared income
    if profile is None or not profile.reliable or profile.typical_monthly_income is None:
        return None, IncomeCheck.not_checked

    observed = profile.typical_monthly_income
    if declared_income <= 0:
        return observed, IncomeCheck.not_checked
    if observed < declared_income * (1 - INCOME_TOLERANCE_SHARE):
        return observed, IncomeCheck.below_declared
    if observed > declared_income * (1 + INCOME_TOLERANCE_SHARE):
        return observed, IncomeCheck.above_declared
    return observed, IncomeCheck.corroborated


def _clamp_score(value: float) -> float:
    return max(0.0, min(100.0, value))


def _time_horizon_score(years: float) -> float:
    # Rises smoothly from 0 at one year to 100 at six, so a month either side of a
    # boundary no longer swings the score
    return _clamp_score((years - 1) * 20)


def _recommendation_strength(composite: float) -> RecommendationStrength:
    # Distance from neutral score, not statistical confidence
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
    # Invented rule
    # Compare declared outflow with statement outflow
    #
    #   declared out = living + debt + current housing
    #   observed out = every debit except savings transfers
    #   gap          = observed - declared
    #
    # Add only a material positive gap to living expenses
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
    # Only a material gap should move the verdict
    if gap <= MATERIALITY_SHARE * declared_outflow:
        return declared_living, declared_outflow, observed_outflow, 0.0

    return declared_living + gap, declared_outflow, observed_outflow, gap


def compute_score(
    session_id: str,
    questionnaire: QuestionnaireCreate,
    statement_monthly_debt: float | None = None,
    statement_profile: StatementProfile | None = None,
    plan: bool = True,
) -> ScoringResult:
    price = questionnaire.purchase_price
    savings = questionnaire.liquid_savings
    # Once-off costs come first; only what is left becomes the deposit
    upfront = finance.upfront_costs(price, savings)
    cash_shortfall = max(upfront.total - savings, 0.0)
    deposit = min(max(savings - upfront.total, 0.0), price)
    annual_rate = settings.prime_rate + settings.bond_margin
    payment = monthly_bond_payment(price, deposit)
    maintenance = price * MAINTENANCE_SHARE / 12
    rates_estimated = questionnaire.monthly_rates is None
    rates = price * RATES_FALLBACK_SHARE / 12 if rates_estimated else questionnaire.monthly_rates
    owner_costs = questionnaire.monthly_levy + rates + maintenance
    rent_estimated = questionnaire.max_rent_utilities is None
    rent = price * RENT_FALLBACK_YIELD / 12 if rent_estimated else questionnaire.max_rent_utilities
    bank_fee = BANK_SERVICE_FEE if price > deposit else 0.0
    declared_debt = sum(debt.monthly_repayment for debt in questionnaire.debts)
    # Invented rule
    # Use the higher debt figure
    monthly_debt = max(declared_debt, statement_monthly_debt or 0.0)

    declared_living = questionnaire.monthly_living_expenses
    (
        effective_living,
        declared_outflow,
        observed_outflow,
        unexplained_outflow,
    ) = _reconcile_outflow(questionnaire, monthly_debt, statement_profile)
    statement_adjusted_expenses = effective_living > declared_living

    # Reporting only
    observed_income, income_check = _income_check(
        questionnaire.net_monthly_income, statement_profile
    )

    base_cash = (
        questionnaire.net_monthly_income
        - effective_living
        - monthly_debt
    )
    buy_money_left = base_cash - payment - bank_fee - owner_costs
    rent_money_left = base_cash - rent
    weighted_tenure, tenure_class, has_ongoing = _debt_tenure(questionnaire)

    gross = questionnaire.gross_monthly_income
    stress_payment = monthly_bond_payment(price, deposit, annual_rate + RATE_STRESS_POINTS)
    # Unknown until both answers are in, except that repeat buyers never qualify
    if questionnaire.first_time_buyer is False:
        first_home_finance = False
    elif questionnaire.first_time_buyer and gross is not None:
        first_home_finance = gross <= FIRST_HOME_FINANCE_INCOME_LIMIT
    else:
        first_home_finance = None
    buy_series, rent_series, break_even = finance.wealth_projection(
        price,
        price - deposit,
        annual_rate,
        payment,
        # ponytail: the bank fee rides with owner costs, so it grows yearly and outlives the bond; a few rand a month either way
        owner_costs + bank_fee,
        rent,
        savings,
    )
    pays_off = break_even is not None and break_even <= questionnaire.time_horizon_years

    factors = FactorScores(
        disposable_income=_clamp_score(
            buy_money_left / questionnaire.net_monthly_income * 100
        ),
        time_horizon=_time_horizon_score(questionnaire.time_horizon_years),
        employment=EMPLOYMENT_SCORES[questionnaire.employment_type.value],
        rate_rise_comfort=RATE_RISE_SCORES[questionnaire.rate_rise_response.value],
    )
    composite = round(
        sum(weight * getattr(factors, name) for name, weight in WEIGHTS.items()), 1
    )

    # Invented gate
    # Weak or costlier buying does not get outvoted by softer factors
    weak_affordability = factors.disposable_income < AFFORDABILITY_GATE_SCORE
    material_rent_advantage = (
        rent_money_left - buy_money_left
        > MATERIAL_RENT_ADVANTAGE_SHARE * questionnaire.net_monthly_income
    )
    affordability_gated = False

    if buy_money_left < 0 and rent_money_left < 0:
        verdict = Verdict.marginal
        strength = RecommendationStrength.low
    elif cash_shortfall > 0:
        # Savings do not cover the once-off costs, so buying is not possible yet
        verdict = Verdict.rent
        strength = RecommendationStrength.high
    elif buy_money_left < 0 <= rent_money_left:
        verdict = Verdict.rent
        strength = RecommendationStrength.high
    elif composite > BUY_THRESHOLD:
        # A buy needs affordability and enough time to recover the upfront costs;
        # one objection makes it marginal, two make it rent
        objections = sum([weak_affordability, material_rent_advantage, not pays_off])
        affordability_gated = weak_affordability or material_rent_advantage
        if objections == 0:
            verdict = Verdict.buy
            strength = _recommendation_strength(composite)
        elif objections >= 2:
            verdict = Verdict.rent
            strength = RecommendationStrength.moderate_high
        else:
            verdict = Verdict.marginal
            strength = RecommendationStrength.low
    elif composite < RENT_THRESHOLD:
        verdict = Verdict.rent
        strength = _recommendation_strength(composite)
    elif weak_affordability and material_rent_advantage:
        # Same gate for a marginal composite score
        affordability_gated = True
        verdict = Verdict.rent
        strength = RecommendationStrength.moderate_high
    else:
        verdict = Verdict.marginal
        strength = _recommendation_strength(composite)

    bond = BondFigures(
        principal=round(price - deposit, 2),
        deposit=round(deposit, 2),
        annual_rate=annual_rate,
        term_years=settings.bond_term_years,
        monthly_payment=round(payment, 2),
    )
    # Plan trials re-run the score; log only the real one
    if plan:
        logger.info(
            "scored session %s: verdict=%s composite=%.1f declared_debt=%.2f "
            "statement_debt=%s monthly_debt=%.2f buy_left=%.2f rent_left=%.2f "
            "declared_income=%.2f observed_income=%s income_check=%s",
            session_id,
            verdict.value,
            composite,
            declared_debt,
            f"{statement_monthly_debt:.2f}" if statement_monthly_debt is not None else "none",
            monthly_debt,
            buy_money_left,
            rent_money_left,
            questionnaire.net_monthly_income,
            f"{observed_income:.2f}" if observed_income is not None else "none",
            income_check.value,
        )
    result = ScoringResult(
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
        target_rent=round(rent, 2),
        rent_estimated=rent_estimated,
        declared_living_expenses=round(declared_living, 2),
        effective_living_expenses=round(effective_living, 2),
        declared_outflow=round(declared_outflow, 2),
        observed_outflow=(
            round(observed_outflow, 2) if observed_outflow is not None else None
        ),
        unexplained_outflow=round(unexplained_outflow, 2),
        statement_adjusted_expenses=statement_adjusted_expenses,
        declared_income=round(questionnaire.net_monthly_income, 2),
        observed_income=(round(observed_income, 2) if observed_income is not None else None),
        income_check=income_check,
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
        # Strict comparison so a tie favours the declared answer
        debt_from_statement=(statement_monthly_debt or 0.0) > declared_debt,
        statement_debt_discrepancy=(
            declared_debt == 0 and (statement_monthly_debt or 0.0) >= MATERIAL_DEBT_AMOUNT
        ),
        upfront_costs=upfront,
        cash_shortfall=round(cash_shortfall, 2),
        ownership_costs=OwnershipCosts(
            bond_repayment=round(payment, 2),
            bank_service_fee=bank_fee,
            levy=round(questionnaire.monthly_levy, 2),
            rates=round(rates, 2),
            rates_estimated=rates_estimated,
            maintenance=round(maintenance, 2),
            total=round(payment + bank_fee + owner_costs, 2),
        ),
        bond_affordability=BondAffordability(
            share_of_gross=round(payment / gross, 4) if gross else None,
            limit_share=BANK_REPAYMENT_LIMIT,
            likely_approval=payment <= BANK_REPAYMENT_LIMIT * gross if gross else None,
        ),
        rate_stress=RateStress(
            annual_rate=annual_rate + RATE_STRESS_POINTS,
            monthly_payment=round(stress_payment, 2),
            increase=round(stress_payment - payment, 2),
        ),
        first_home_finance_eligible=first_home_finance,
        projection=WealthProjection(
            buy=buy_series, rent=rent_series, break_even_year=break_even
        ),
        pays_off_within_stay=pays_off,
    )
    if plan and not _buying_fits(result):
        result.savings_plan = _savings_plan(
            questionnaire,
            statement_monthly_debt,
            statement_profile,
            monthly_spare=base_cash - questionnaire.current_housing_cost,
        )
    return result


def _buying_fits(result: ScoringResult) -> bool:
    # Money only: the other factors may still favour renting
    return (
        result.cash_shortfall == 0
        and result.buy_money_left >= 0
        and result.bond_affordability.likely_approval is not False
    )


def _savings_plan(
    questionnaire: QuestionnaireCreate,
    statement_monthly_debt: float | None,
    statement_profile: StatementProfile | None,
    monthly_spare: float,
) -> SavingsPlan:
    # In today's rand the price stays put, so more savings only ever helps:
    # search for the smallest amount that makes buying fit
    def fits(savings: float) -> bool:
        trial = questionnaire.model_copy(update={"liquid_savings": savings})
        return _buying_fits(
            compute_score("plan", trial, statement_monthly_debt, statement_profile, plan=False)
        )

    price = questionnaire.purchase_price
    low = questionnaire.liquid_savings
    high = price + finance.upfront_costs(price, price).total  # cash buyer
    target = None
    if fits(high):
        while high - low > 100:
            middle = (low + high) / 2
            low, high = (low, middle) if fits(middle) else (middle, high)
        target = float(math.ceil(high / 100) * 100)  # up to R100, so it still fits
    months = (
        finance.months_to_save(
            questionnaire.liquid_savings,
            target,
            monthly_spare * SAVINGS_SUGGESTED_SHARE,
            SAVINGS_REAL_RETURN,
            SAVINGS_PLAN_MAX_MONTHS,
        )
        if target is not None and monthly_spare > 0
        else None
    )
    return SavingsPlan(
        target_savings=target,
        current_savings=questionnaire.liquid_savings,
        monthly_spare=round(monthly_spare, 2),
        suggested_months=months,
    )
