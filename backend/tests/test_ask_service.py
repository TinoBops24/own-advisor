import json

import pytest

from app.models.questionnaire import (
    EmploymentType,
    LivingArrangement,
    QuestionnaireCreate,
    RateRiseResponse,
)
from app.models.scoring import AskTurn
from app.services.api_client import _rand
from app.services.ask_service import _topic, build_fallback_answer, build_prompt, parse_reply
from app.services.decision_engine import compute_score


@pytest.fixture
def example():
    # The landing page's worked example: a clear Buy
    q = QuestionnaireCreate(
        net_monthly_income=65_000,
        gross_monthly_income=89_700,
        first_time_buyer=True,
        living_arrangement=LivingArrangement.renting,
        current_housing_cost=12_500,
        liquid_savings=180_000,
        purchase_price=1_150_000,
        monthly_living_expenses=22_000,
        debts=[],
        employment_type=EmploymentType.permanent,
        time_horizon_years=7,
        max_rent_utilities=12_500,
        rate_rise_response=RateRiseResponse.cover,
    )
    return compute_score("session", q), q


def test_topics(example):
    result, _ = example
    assert _topic("Why does it say Buy?") == "why"
    assert _topic("Where does the R 79 239 come from?", result) == "costs"
    assert _topic("What if interest rates go up?") == "rates"
    assert _topic("What does my score mean?") == "score"
    assert _topic("Tell me a joke") == "other"


def test_fallback_working_adds_up(example):
    result, q = example
    why = build_fallback_answer("why buy", result, q)
    assert [r.value for r in why.working if r.total] == [_rand(result.buy_money_left)]
    spent = result.effective_living_expenses + result.total_monthly_debt + result.ownership_costs.total
    assert q.net_monthly_income - spent == pytest.approx(result.buy_money_left, abs=0.01)

    score = build_fallback_answer("my score", result, q)
    parts = sum(float(r.value) for r in score.working if not r.total)
    assert parts == pytest.approx(result.composite_score, abs=0.1)


def test_reply_must_quote_real_amounts(example):
    result, q = example
    good = json.dumps({
        "answer": f"Buying leaves you {_rand(result.buy_money_left)} a month.",
        "working": [{"label": "Left if you buy", "value": _rand(result.buy_money_left), "total": True}],
        "sources": ["monthly", "made-up"],
    })
    answer = parse_reply(good, result, q, None)
    assert answer is not None and answer.sources == ["monthly"]

    invented = good.replace(_rand(result.buy_money_left), "R 31 999")
    assert parse_reply(invented, result, q, None) is None
    assert parse_reply("not json", result, q, None) is None


def test_prompt_builds(example):
    result, q = example
    prompt = build_prompt("Why Buy {really}?", [AskTurn(role="user", content="hi")], result, q, None)
    assert "Why Buy {really}?" in prompt and "Person: hi" in prompt
