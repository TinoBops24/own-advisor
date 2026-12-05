import pytest
from pydantic import ValidationError

from app.models.questionnaire import (
    DebtEntry,
    DebtType,
    EmploymentType,
    LivingArrangement,
    QuestionnaireCreate,
    RateRiseResponse,
)
from app.models.scoring import DebtTenureClass, RecommendationStrength, Verdict
from app.models.transaction import StatementProfile
from app.services.decision_engine import (
    _recommendation_strength,
    compute_score,
    monthly_bond_payment,
)


def questionnaire(**overrides) -> QuestionnaireCreate:
    values = {
        "net_monthly_income": 50_000,
        "living_arrangement": LivingArrangement.renting,
        "current_housing_cost": 10_000,
        "liquid_savings": 100_000,
        "purchase_price": 1_000_000,
        "monthly_living_expenses": 15_000,
        "debts": [],
        "employment_type": EmploymentType.permanent,
        "time_horizon_years": 7,
        "max_rent_utilities": 12_000,
        "rate_rise_response": RateRiseResponse.cut_back,
    }
    values.update(overrides)
    return QuestionnaireCreate(**values)


def fixed_debt(
    repayment: float, months: int, debt_type: DebtType = DebtType.personal_loan
) -> DebtEntry:
    return DebtEntry(
        debt_type=debt_type,
        monthly_repayment=repayment,
        remaining_months=months,
    )


def test_standard_bond_formula_and_cash_purchase():
    assert monthly_bond_payment(1_000_000, 1_000_000) == 0
    assert monthly_bond_payment(1_000_000, 100_000, annual_rate=10.5, years=20) == pytest.approx(
        8_985.42, abs=0.01
    )


def test_current_housing_cost_is_context_not_a_cash_flow_deduction():
    # Do not subtract current housing twice
    baseline = compute_score("session", questionnaire(current_housing_cost=0))
    with_housing = compute_score("session", questionnaire(current_housing_cost=12_000))

    assert with_housing.current_housing_cost == 12_000
    assert with_housing.target_rent == 12_000
    assert with_housing.buy_money_left == baseline.buy_money_left
    assert with_housing.rent_money_left == baseline.rent_money_left
    assert with_housing.composite_score == baseline.composite_score


def test_cash_flow_uses_net_income_and_counts_each_input_once():
    debt = fixed_debt(5_000, 24)
    result = compute_score("session", questionnaire(debts=[debt], monthly_levy=1_500))

    costs = result.ownership_costs
    expected_payment = monthly_bond_payment(1_000_000, result.bond.deposit)
    expected_maintenance = 1_000_000 * 0.01 / 12
    expected_base = 50_000 - 15_000 - 5_000
    assert result.total_monthly_debt == 5_000
    assert costs.bond_repayment == pytest.approx(expected_payment, abs=0.01)
    assert costs.maintenance == pytest.approx(expected_maintenance, abs=0.01)
    assert costs.levy == 1_500
    assert costs.rates == pytest.approx(1_000_000 * 0.007 / 12, abs=0.01)
    assert costs.rates_estimated is True
    assert costs.bank_service_fee == 69
    assert costs.total == pytest.approx(
        costs.bond_repayment + costs.bank_service_fee + costs.levy + costs.rates + costs.maintenance,
        abs=0.02,
    )
    assert result.buy_money_left == pytest.approx(expected_base - costs.total, abs=0.02)
    assert result.rent_money_left == 18_000
    assert result.money_left_difference == pytest.approx(
        result.buy_money_left - result.rent_money_left, abs=0.01
    )


@pytest.mark.parametrize(
    ("years", "expected"),
    [(0, 0), (1, 0), (2, 20), (2.9, 38), (3, 40), (5.9, 98), (6, 100), (50, 100)],
)
def test_time_horizon_rises_smoothly_to_six_years(years: float, expected: float):
    result = compute_score("session", questionnaire(time_horizon_years=years))
    assert result.factor_scores.time_horizon == pytest.approx(expected)


def test_four_factor_mappings_and_weights():
    result = compute_score(
        "session",
        questionnaire(
            liquid_savings=1_000_000,
            monthly_living_expenses=0,
            max_rent_utilities=1,
            employment_type=EmploymentType.contract,
            time_horizon_years=4,
            rate_rise_response=RateRiseResponse.cover,
        ),
    )
    disposable = result.buy_money_left / 50_000 * 100
    assert result.factor_scores.disposable_income == pytest.approx(disposable, abs=0.01)
    assert result.factor_scores.time_horizon == 60
    assert result.factor_scores.employment == 50
    assert result.factor_scores.rate_rise_comfort == 100
    expected = disposable * 0.40 + 60 * 0.25 + 50 * 0.25 + 100 * 0.10
    assert result.composite_score == round(expected, 1)


@pytest.mark.parametrize(
    ("score", "strength"),
    [
        (50, RecommendationStrength.low),
        (55, RecommendationStrength.low),
        (56, RecommendationStrength.moderate),
        (65, RecommendationStrength.moderate),
        (66, RecommendationStrength.moderate_high),
        (75, RecommendationStrength.moderate_high),
        (76, RecommendationStrength.high),
    ],
)
def test_recommendation_strength_is_distance_not_confidence(score, strength):
    assert _recommendation_strength(score) is strength


def test_weighted_debt_tenure_and_ongoing_debt_are_informational():
    debts = [
        fixed_debt(8_000, 24, DebtType.vehicle_finance),
        fixed_debt(2_000, 60),
        DebtEntry(debt_type=DebtType.credit_card, monthly_repayment=1_000, ongoing=True),
    ]
    result = compute_score("session", questionnaire(debts=debts))

    assert result.weighted_debt_tenure_months == 31.2
    assert result.debt_tenure_classification is DebtTenureClass.medium
    assert result.has_ongoing_debt is True
    assert result.total_monthly_debt == 11_000


@pytest.mark.parametrize(
    ("months", "classification"),
    [(12, DebtTenureClass.short), (13, DebtTenureClass.medium), (60, DebtTenureClass.medium), (61, DebtTenureClass.long)],
)
def test_debt_tenure_classification_boundaries(months, classification):
    result = compute_score("session", questionnaire(debts=[fixed_debt(1_000, months)]))
    assert result.debt_tenure_classification is classification


def test_zero_debt_has_no_tenure():
    result = compute_score("session", questionnaire())
    assert result.weighted_debt_tenure_months is None
    assert result.debt_tenure_classification is DebtTenureClass.none
    assert result.has_ongoing_debt is False


def test_negative_buy_cash_with_affordable_rent_forces_rent():
    result = compute_score(
        "session",
        questionnaire(
            net_monthly_income=20_000,
            monthly_living_expenses=8_000,
            purchase_price=2_000_000,
            liquid_savings=0,
            max_rent_utilities=8_000,
        ),
    )
    assert result.buy_money_left < 0
    assert result.rent_money_left >= 0
    assert result.factor_scores.disposable_income == 0
    assert result.verdict is Verdict.rent
    assert result.recommendation_strength is RecommendationStrength.high


def test_both_negative_scenarios_are_marginal():
    result = compute_score(
        "session",
        questionnaire(
            net_monthly_income=10_000,
            monthly_living_expenses=12_000,
            purchase_price=2_000_000,
            liquid_savings=0,
            max_rent_utilities=8_000,
        ),
    )
    assert result.buy_money_left < 0
    assert result.rent_money_left < 0
    assert result.verdict is Verdict.marginal
    assert result.recommendation_strength is RecommendationStrength.low


def test_statement_debt_raises_effective_monthly_debt():
    higher_observed = compute_score(
        "session", questionnaire(debts=[fixed_debt(2_000, 12)]), statement_monthly_debt=6_000
    )
    assert higher_observed.total_monthly_debt == 6_000
    assert higher_observed.statement_monthly_debt == 6_000
    assert higher_observed.statement_debt_discrepancy is False

    higher_declared = compute_score(
        "session", questionnaire(debts=[fixed_debt(8_000, 12)]), statement_monthly_debt=6_000
    )
    assert higher_declared.total_monthly_debt == 8_000

    undeclared = compute_score("session", questionnaire(debts=[]), statement_monthly_debt=5_000)
    assert undeclared.total_monthly_debt == 5_000
    assert undeclared.statement_debt_discrepancy is True


def test_statement_monthly_debt_counts_each_debit_order_once():
    from app.models.transaction import Category, ClassifiedTransaction, SourceTier
    from app.services.session_service import statement_monthly_debt

    def txn(description: str, amount: float) -> ClassifiedTransaction:
        return ClassifiedTransaction(
            description=description,
            amount=amount,
            category=Category.debt_servicing,
            confidence=1.0,
            source_tier=SourceTier.prefix,
        )

    # A three-month statement repeats the bond three times
    rows = [
        txn("NEDBHL 80039505165001", -9_500.0),
        txn("NEDBHL 80039505165001", -9_500.0),
        txn("NEDBHL 80039505165001", -9_500.0),
        txn("WESBANK VEH 0123", -3_500.0),
    ]
    assert statement_monthly_debt(rows) == 13_000
    assert statement_monthly_debt([]) is None


def statement_profile(reliable: bool, total_outflow: float | None) -> StatementProfile:
    return StatementProfile(
        months_seen=2,
        complete_months=1 if reliable else 0,
        dated_share=1.0,
        classified_share=0.2,  # poor on purpose: classification is not a gate
        reliable=reliable,
        typical_total_outflow=total_outflow,
    )


# Default declared outflow is 25k a month
DECLARED_OUTFLOW = 15_000 + 10_000


def test_undeclared_outflow_is_added_to_living_expenses():
    # Missing outflow is added to living expenses
    result = compute_score(
        "session",
        questionnaire(),
        statement_profile=statement_profile(reliable=True, total_outflow=40_000),
    )
    assert result.declared_outflow == DECLARED_OUTFLOW
    assert result.observed_outflow == 40_000
    assert result.unexplained_outflow == 15_000
    assert result.effective_living_expenses == 15_000 + 15_000
    assert result.statement_adjusted_expenses is True
    assert result.rent_money_left == 50_000 - 30_000 - 12_000


def test_outflow_matching_the_declared_figures_changes_nothing():
    result = compute_score(
        "session",
        questionnaire(),
        statement_profile=statement_profile(reliable=True, total_outflow=DECLARED_OUTFLOW),
    )
    assert result.unexplained_outflow == 0
    assert result.effective_living_expenses == 15_000
    assert result.statement_adjusted_expenses is False


def test_immaterial_gap_does_not_move_the_verdict():
    # 10% is below the materiality bar
    result = compute_score(
        "session",
        questionnaire(),
        statement_profile=statement_profile(
            reliable=True, total_outflow=DECLARED_OUTFLOW * 1.10
        ),
    )
    assert result.observed_outflow == pytest.approx(27_500)
    assert result.unexplained_outflow == 0
    assert result.effective_living_expenses == 15_000
    assert result.statement_adjusted_expenses is False


def test_rent_paid_in_cash_is_not_charged_twice():
    # Declared rent cancels the matching statement outflow
    result = compute_score(
        "session",
        questionnaire(current_housing_cost=10_000),
        statement_profile=statement_profile(reliable=True, total_outflow=25_000),
    )
    # Rent shows up in observed outflow but was declared, so no gap
    assert result.unexplained_outflow == 0
    assert result.effective_living_expenses == 15_000


def test_undeclared_debt_is_not_counted_twice():
    # Debt uplift should not also become living spend
    result = compute_score(
        "session",
        questionnaire(debts=[fixed_debt(2_000, 12)]),
        statement_monthly_debt=8_000,
        statement_profile=statement_profile(reliable=True, total_outflow=33_000),
    )
    assert result.total_monthly_debt == 8_000
    # Declared out = living 15k + effective debt 8k + housing 10k = 33k
    assert result.declared_outflow == 33_000
    assert result.unexplained_outflow == 0
    assert result.effective_living_expenses == 15_000


def test_unreliable_statement_never_adjusts_the_verdict():
    result = compute_score(
        "session",
        questionnaire(),
        statement_profile=statement_profile(reliable=False, total_outflow=90_000),
    )
    assert result.observed_outflow is None
    assert result.unexplained_outflow == 0
    assert result.effective_living_expenses == 15_000
    assert result.statement_adjusted_expenses is False


def test_no_statement_keeps_declared_expenses():
    result = compute_score("session", questionnaire())
    assert result.declared_living_expenses == 15_000
    assert result.effective_living_expenses == 15_000
    assert result.observed_outflow is None
    assert result.unexplained_outflow == 0
    assert result.statement_adjusted_expenses is False


def test_affordability_gate_forces_rent_when_weak_and_renting_materially_cheaper():
    # Commitment factors alone would say buy; affordability blocks it
    result = compute_score(
        "session",
        questionnaire(
            net_monthly_income=30_500,
            monthly_living_expenses=10_000,
            purchase_price=1_800_000,
            liquid_savings=200_000,
            max_rent_utilities=9_000,
            time_horizon_years=10,
            rate_rise_response=RateRiseResponse.cover,
        ),
    )
    assert result.composite_score > 55
    assert result.factor_scores.disposable_income < 40
    assert result.rent_money_left - result.buy_money_left > 0.10 * 30_500
    assert result.affordability_gated is True
    assert result.verdict is Verdict.rent
    assert result.recommendation_strength is RecommendationStrength.moderate_high


def test_affordability_gate_is_marginal_when_only_one_condition_holds():
    # Weak affordability, but renting is nearly as expensive as buying
    result = compute_score(
        "session",
        questionnaire(
            net_monthly_income=30_500,
            monthly_living_expenses=10_000,
            purchase_price=1_800_000,
            liquid_savings=200_000,
            max_rent_utilities=17_000,
            time_horizon_years=10,
            rate_rise_response=RateRiseResponse.cover,
        ),
    )
    assert result.composite_score > 55
    assert result.factor_scores.disposable_income < 40
    assert result.rent_money_left - result.buy_money_left <= 0.10 * 30_500
    assert result.pays_off_within_stay is True
    assert result.affordability_gated is True
    assert result.verdict is Verdict.marginal
    assert result.recommendation_strength is RecommendationStrength.low


def test_gate_does_not_touch_affordable_buys():
    result = compute_score("session", questionnaire(time_horizon_years=10))
    assert result.factor_scores.disposable_income >= 40
    assert result.affordability_gated is False
    assert result.verdict is Verdict.buy


def test_gate_resolves_marginal_composite_to_rent_when_both_signals_hold():
    # A composite inside the marginal band does not outrank
    # affordability signals that are themselves decisive
    result = compute_score(
        "session",
        questionnaire(
            net_monthly_income=32_000,
            monthly_living_expenses=6_000,
            purchase_price=1_850_000,
            liquid_savings=150_000,
            max_rent_utilities=9_000,
            time_horizon_years=3.5,
            rate_rise_response=RateRiseResponse.cut_back,
        ),
    )
    assert 45 < result.composite_score < 55
    assert result.factor_scores.disposable_income < 40
    assert result.rent_money_left - result.buy_money_left > 0.10 * 32_000
    assert result.affordability_gated is True
    assert result.verdict is Verdict.rent
    assert result.recommendation_strength is RecommendationStrength.moderate_high


def test_gate_leaves_marginal_composite_alone_when_only_one_signal_holds():
    # Weak affordability alone does not force rent
    result = compute_score(
        "session",
        questionnaire(
            net_monthly_income=32_000,
            monthly_living_expenses=6_000,
            purchase_price=1_850_000,
            liquid_savings=150_000,
            max_rent_utilities=18_000,
            time_horizon_years=3.5,
            rate_rise_response=RateRiseResponse.cut_back,
        ),
    )
    assert 45 < result.composite_score < 55
    assert result.factor_scores.disposable_income < 40
    assert result.rent_money_left - result.buy_money_left <= 0.10 * 32_000
    assert result.affordability_gated is False
    assert result.verdict is Verdict.marginal


def test_debt_term_validation_and_nested_serialization():
    with pytest.raises(ValidationError):
        DebtEntry(debt_type=DebtType.personal_loan, monthly_repayment=1_000)
    with pytest.raises(ValidationError):
        DebtEntry(
            debt_type=DebtType.credit_card,
            monthly_repayment=1_000,
            remaining_months=12,
            ongoing=True,
        )

    payload = questionnaire(debts=[fixed_debt(1_500, 18)]).model_dump(mode="json")
    assert payload["net_monthly_income"] == 50_000
    assert payload["living_arrangement"] == "renting"
    assert payload["debts"] == [
        {
            "debt_type": "personal_loan",
            "monthly_repayment": 1_500,
            "remaining_months": 18,
            "ongoing": False,
        }
    ]


def test_blank_rent_is_estimated_from_the_price():
    result = compute_score("session", questionnaire(max_rent_utilities=None, purchase_price=1_500_000))
    assert result.rent_estimated
    assert result.target_rent == pytest.approx(1_500_000 * 0.08 / 12, abs=0.01)


def test_no_savings_plan_when_buying_already_fits():
    assert compute_score("session", questionnaire()).savings_plan is None


def test_savings_plan_targets_the_once_off_costs():
    q = questionnaire(liquid_savings=20_000)
    plan = compute_score("session", q).savings_plan
    # The target is the least that makes buying fit, to the nearest R100 above
    assert compute_score("s", q.model_copy(update={"liquid_savings": plan.target_savings})).savings_plan is None
    assert compute_score("s", q.model_copy(update={"liquid_savings": plan.target_savings - 200})).savings_plan
    # Spare money is after current housing; half of it is saved
    assert plan.monthly_spare == 50_000 - 15_000 - 10_000
    assert plan.suggested_months == 5


def test_savings_plan_when_a_bigger_deposit_fixes_the_monthly_cost():
    # Enough for the once-off costs, but the full bond doesn't fit the month
    q = questionnaire(liquid_savings=100_000, monthly_living_expenses=40_000)
    result = compute_score("session", q)
    assert result.cash_shortfall == 0 and result.buy_money_left < 0
    assert result.savings_plan.target_savings > 100_000


def test_savings_plan_without_a_target_when_running_costs_alone_dont_fit():
    # Levy alone outruns the month, so even a cash buyer can't carry it
    plan = compute_score("session", questionnaire(monthly_levy=40_000)).savings_plan
    assert plan.target_savings is None and plan.suggested_months is None
