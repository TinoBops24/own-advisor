import pytest

from app.models.questionnaire import DebtType, EmploymentType, PropertyType, RateRiseResponse
from app.models.scoring import RecommendationStrength, Verdict
from app.services.decision_engine import compute_score, monthly_bond_payment
from app.config import DEEDS_BOND_FEES, DEEDS_TRANSFER_FEES
from app.services.finance import conveyancing_fee, deeds_office_fee, transfer_duty, upfront_costs
from tests.test_decision_engine import fixed_debt, questionnaire


@pytest.mark.parametrize(
    ("price", "duty"),
    [
        (1_000_000, 0),
        (1_210_000, 0),
        (1_500_000, 8_700),  # 3% of the amount above R1 210 000
        (2_000_000, 33_786),  # R13 614 + 6% above R1 663 800
        (3_000_000, 107_356),  # R106 784 + 11% above R2 994 800
    ],
)
def test_transfer_duty_follows_the_sars_brackets(price, duty):
    assert transfer_duty(price) == pytest.approx(duty)


@pytest.mark.parametrize(
    ("value", "fee"),
    [
        (100_000, 6_875),
        (100_001, 7_975),  # a started R50 000 step is charged in full
        (500_000, 15_675),  # bands meet without a jump
        (1_000_000, 26_275),
        (1_150_000, 28_395),
        (5_000_000, 68_675),
        (10_000_000, 95_375),
    ],
)
def test_conveyancing_fee_follows_the_lssa_july_2026_guideline(value, fee):
    assert conveyancing_fee(value) == fee


@pytest.mark.parametrize(
    ("value", "transfer_fee", "bond_fee"),
    [(100_000, 50, 561), (1_000_000, 1_546, 1_546), (1_500_000, 1_738, 1_738), (25_000_000, 7_751, 6_781)],
)
def test_deeds_office_fees_from_april_2026(value, transfer_fee, bond_fee):
    assert deeds_office_fee(value, DEEDS_TRANSFER_FEES) == transfer_fee
    assert deeds_office_fee(value, DEEDS_BOND_FEES) == bond_fee


def test_upfront_costs_for_the_example_home():
    # R1 150 000 home with R180 000 saved: no duty, LSSA fees plus VAT, Deeds Office fees, initiation fee
    costs = upfront_costs(1_150_000, 180_000)
    assert costs.transfer_duty == 0
    assert costs.transfer_attorney_fee == pytest.approx(28_395 * 1.15, abs=0.01)
    assert costs.bond_attorney_fee == pytest.approx(28_395 * 1.15, abs=0.01)
    # FICA for one buyer plus sundries, on each of the two instructions, with VAT
    assert costs.attorney_disbursements == pytest.approx(2 * (375 + 1_500) * 1.15, abs=0.01)
    # Registration fee plus R52 lodgement, for the transfer and for the bond
    assert costs.deeds_office_fees == (1_738 + 52) + (1_738 + 52)
    assert costs.bank_initiation_fee == 6_037.50
    assert costs.total == pytest.approx(
        costs.transfer_duty
        + costs.transfer_attorney_fee
        + costs.bond_attorney_fee
        + costs.attorney_disbursements
        + costs.deeds_office_fees
        + costs.bank_initiation_fee,
        abs=0.01,
    )


def test_a_cash_buyer_pays_no_bond_costs():
    cash = upfront_costs(1_000_000, 2_000_000)
    assert cash.bond_attorney_fee == 0
    assert cash.bank_initiation_fee == 0
    assert cash.attorney_disbursements == pytest.approx((375 + 1_500) * 1.15, abs=0.01)
    assert cash.deeds_office_fees == 1_546 + 52
    # No bond, so no monthly bank fee either
    result = compute_score("session", questionnaire(liquid_savings=2_000_000))
    assert result.ownership_costs.bank_service_fee == 0


def test_upfront_costs_come_out_of_savings_before_the_deposit():
    result = compute_score("session", questionnaire())
    assert result.cash_shortfall == 0
    assert result.bond.deposit == pytest.approx(100_000 - result.upfront_costs.total, abs=0.01)
    assert result.bond.principal == pytest.approx(1_000_000 - result.bond.deposit, abs=0.01)


def test_savings_short_of_the_upfront_costs_means_rent_for_now():
    result = compute_score("session", questionnaire(liquid_savings=20_000, time_horizon_years=10))
    assert result.cash_shortfall == pytest.approx(result.upfront_costs.total - 20_000, abs=0.01)
    assert result.bond.deposit == 0
    assert result.verdict is Verdict.rent
    assert result.recommendation_strength is RecommendationStrength.high


def test_levy_and_rates_count_as_costs_of_owning():
    without = compute_score("session", questionnaire())
    with_levy = compute_score("session", questionnaire(monthly_levy=2_000))
    assert without.ownership_costs.rates > 0
    assert without.buy_money_left - with_levy.buy_money_left == pytest.approx(2_000, abs=0.01)
    assert with_levy.rent_money_left == without.rent_money_left


def test_given_rates_replace_the_estimate():
    estimated = compute_score("session", questionnaire())
    given = compute_score("session", questionnaire(monthly_rates=950))
    assert estimated.ownership_costs.rates_estimated is True
    assert given.ownership_costs.rates == 950
    assert given.ownership_costs.rates_estimated is False


def test_bond_affordability_needs_gross_income():
    unknown = compute_score("session", questionnaire())
    assert unknown.bond_affordability.share_of_gross is None
    assert unknown.bond_affordability.likely_approval is None

    comfortable = compute_score("session", questionnaire(gross_monthly_income=70_000))
    repayment = comfortable.bond.monthly_payment
    assert comfortable.bond_affordability.share_of_gross == pytest.approx(repayment / 70_000, abs=1e-4)
    assert comfortable.bond_affordability.likely_approval is True

    # Repayment at 31% of gross income, just over the usual limit
    stretched = compute_score("session", questionnaire(gross_monthly_income=repayment / 0.31))
    assert stretched.bond_affordability.likely_approval is False


def test_rate_stress_reprices_the_same_bond_two_points_higher():
    result = compute_score("session", questionnaire())
    stress = result.rate_stress
    assert stress.annual_rate == pytest.approx(result.bond.annual_rate + 2)
    assert stress.monthly_payment == pytest.approx(
        monthly_bond_payment(1_000_000, result.bond.deposit, annual_rate=stress.annual_rate),
        abs=0.01,
    )
    assert stress.increase == pytest.approx(stress.monthly_payment - result.bond.monthly_payment, abs=0.01)


@pytest.mark.parametrize(
    ("first_time", "gross", "eligible"),
    [
        (True, 20_000, True),
        (True, 22_000, True),
        (True, 30_000, False),
        (False, 20_000, False),
        (False, None, False),
        (None, 20_000, None),
        (True, None, None),
    ],
)
def test_first_home_finance_eligibility(first_time, gross, eligible):
    result = compute_score(
        "session", questionnaire(first_time_buyer=first_time, gross_monthly_income=gross)
    )
    assert result.first_home_finance_eligible is eligible


def test_projection_starts_from_todays_position():
    result = compute_score("session", questionnaire())
    projection = result.projection
    assert len(projection.buy) == len(projection.rent) == 31
    # Equity today is the home less selling costs and the bond
    assert projection.buy[0] == pytest.approx(1_000_000 * 0.93 - result.bond.principal, abs=1)
    # The renter keeps all of their savings
    assert projection.rent[0] == 100_000


def test_buying_that_pays_off_after_the_planned_stay_is_not_a_buy():
    # Affordable and only modestly dearer than renting, so the payback period is the only objection
    common = dict(
        net_monthly_income=80_000,
        monthly_living_expenses=13_000,
        purchase_price=1_150_000,
        liquid_savings=180_000,
        max_rent_utilities=8_600,
        monthly_levy=1_800,
    )
    short_stay = compute_score("session", questionnaire(**common, time_horizon_years=8))
    assert short_stay.factor_scores.disposable_income >= 40
    assert short_stay.rent_money_left - short_stay.buy_money_left <= 0.10 * 80_000
    assert short_stay.pays_off_within_stay is False
    assert short_stay.affordability_gated is False
    assert short_stay.verdict is Verdict.marginal

    long_stay = compute_score("session", questionnaire(**common, time_horizon_years=25))
    assert long_stay.pays_off_within_stay is True
    assert long_stay.verdict is Verdict.buy


def test_example_household_rents_for_an_eight_year_plan():
    # The worked example from the design mock-ups
    result = compute_score(
        "session",
        questionnaire(
            net_monthly_income=52_000,
            current_housing_cost=11_000,
            liquid_savings=180_000,
            purchase_price=1_150_000,
            monthly_living_expenses=13_000,
            debts=[fixed_debt(4_200, 30, DebtType.vehicle_finance)],
            time_horizon_years=8,
            max_rent_utilities=8_600,
            gross_monthly_income=70_000,
            first_time_buyer=True,
            property_type=PropertyType.sectional_title,
            monthly_levy=1_800,
        ),
    )
    assert result.upfront_costs.transfer_duty == 0
    assert result.bond_affordability.likely_approval is True
    assert result.first_home_finance_eligible is False
    assert result.projection.break_even_year > 8
    assert result.verdict is Verdict.rent


@pytest.mark.parametrize(
    ("employment", "score"),
    [(EmploymentType.permanent, 100), (EmploymentType.contract, 50), (EmploymentType.self_employed, 50)],
)
def test_employment_type_scores(employment, score):
    result = compute_score("session", questionnaire(employment_type=employment))
    assert result.factor_scores.employment == score


@pytest.mark.parametrize(
    ("response", "score"),
    [(RateRiseResponse.cover, 100), (RateRiseResponse.cut_back, 50), (RateRiseResponse.struggle, 0)],
)
def test_rate_rise_answer_scores(response, score):
    result = compute_score("session", questionnaire(rate_rise_response=response))
    assert result.factor_scores.rate_rise_comfort == score


def test_sessions_from_before_the_update_map_to_the_new_answers():
    from app.db.session import SessionRow
    from app.services.session_service import _employment, _rate_rise

    old = SessionRow(job_city_stability=True, risk_appetite=5)
    assert _employment(old) is EmploymentType.permanent
    assert _rate_rise(old) is RateRiseResponse.cover
    unsure = SessionRow(job_city_stability=False, risk_appetite=1)
    assert _employment(unsure) is EmploymentType.contract
    assert _rate_rise(unsure) is RateRiseResponse.struggle
    new = SessionRow(employment_type="self_employed", rate_rise_response="cut_back")
    assert _employment(new) is EmploymentType.self_employed
    assert _rate_rise(new) is RateRiseResponse.cut_back


def test_months_to_save():
    from app.services.finance import months_to_save

    assert months_to_save(10_000, 5_000, 1_000, 0.0, 360) == 0
    assert months_to_save(0, 12_000, 1_000, 0.0, 360) == 12
    # Interest shortens the wait: 120 months at 0%
    assert months_to_save(0, 120_000, 1_000, 0.05, 360) < 120
    assert months_to_save(0, 1_000_000, 100, 0.0, 360) is None
