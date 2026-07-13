# LLM client.
# Returns None on failure. The deterministic calculation never depends on it.

import asyncio
import json
import logging
import random
import re

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.config import settings
from app.models.questionnaire import QuestionnaireCreate
from app.models.scoring import ExplanationContent, ScoringResult, Verdict
from app.models.transaction import Category

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 3
BACKOFF_BASE_SECONDS = 1.0
REQUEST_TIMEOUT_SECONDS = 30.0

COHERE_CHAT_URL = "https://api.cohere.com/v2/chat"

TAXONOMY = ", ".join(c.value for c in Category)

CLASSIFY_PROMPT = """Classify this South African bank transaction description.

Description: "{description}"

Return ONLY valid JSON:
{{"category": "<one of: {taxonomy}>", "confidence": <0.0 to 1.0>}}

Category meanings:
- housing_cost: rent, levies, municipal rates, water, electricity
- transport: fuel, ride hailing, tolls, public transport
- debt_servicing: loan, bond or vehicle finance repayments, credit card payments, finance charges
- essential_living: groceries, supermarkets, pharmacy, basic food and health
- non_essential: dining, takeaways, retail, subscriptions, telecoms, entertainment, travel
- savings_transfer: investments, brokerage, crypto, savings deposits
- uncategorised: cannot tell"""

EXPLAIN_PROMPT = """Write a short explanation of a calculated buy-or-rent result for a South African first-time home buyer.

The calculation is final. Do not change the recommendation, invent figures, predict property growth, discuss products, or imply loan approval.

Use direct, ordinary language. Explain the financial consequence before the scoring mechanics. Do not use the terms composite score, factor score, threshold, affordability gate, disposable income score, verdict, or risk appetite. Avoid filler, motivational language, metaphors, and repeated conclusions.

Return ONLY valid JSON in this exact shape:
{{"summary": "one or two short sentences", "key_reasons": ["reason one", "reason two"]}}

Rules:
- summary: at most 45 words; state what the result means once.
- key_reasons: two or three items; at most 30 words each; lead with the monthly buying-versus-renting comparison.
- Use the supplied rounded rand amounts exactly.
- Mention the bank statement only if it changed an input or exposed undeclared debt.
- Mention personal stability or planned stay only when it helps explain the result.
- If both options are short each month, say neither currently fits the budget.
- Do not use markdown.

Calculated result:
- Recommendation: {verdict}
- Required heading, supplied separately by the application: {title}
- Buying monthly position: {buy_position}
- Renting monthly position: {rent_position}
- Monthly cash-flow advantage: {advantage}
- Estimated bond repayment: {payment}
- Estimated maintenance allowance: {maintenance}
- Purchase price: {price}
- Deposit: {deposit}
- Monthly debt used: {debt}
- Monthly living costs used: {living}
- Planned stay: {years:g} years
- Expects stable work and location: {stable}
- Comfort with financial uncertainty: {risk} out of 5
- Statement changed living costs: {living_adjusted}
- Additional monthly outflow included from statement: {unexplained}
- Statement exposed undeclared debt: {debt_discrepancy}
- Affordability rather than the blended score determined the result: {gated}
"""


def _rand(value: float) -> str:
    return f"R {abs(round(value)):,}".replace(",", " ")


def _cash_position(value: float) -> str:
    if value < 0:
        return f"short by {_rand(value)}"
    return f"{_rand(value)} left"


def _explanation_title(verdict: Verdict) -> str:
    if verdict is Verdict.buy:
        return "Why buying fits your numbers"
    if verdict is Verdict.rent:
        return "Why renting fits your numbers"
    return "Why this is a close call"


def _time_horizon_reason(years: float) -> str:
    if years < 3:
        return "You plan to stay for less than three years, leaving less time to recover the upfront costs of buying."
    if years < 6:
        return "Your planned stay of three to six years does not strongly favour buying or renting."
    return "You plan to stay for at least six years, giving you more time to spread the upfront costs of buying."


def build_fallback_explanation(
    result: ScoringResult, questionnaire: QuestionnaireCreate
) -> object:
    """Build useful, exact copy when the optional LLM is unavailable."""

    comparison = (
        f"Buying would leave you {_cash_position(result.buy_money_left)}; "
        f"renting would leave you {_cash_position(result.rent_money_left)}."
    )

    if result.buy_money_left < 0 and result.rent_money_left < 0:
        summary = "Neither option currently fits within the monthly budget you entered."
        next_step = "Check a lower purchase price and rent amount before comparing the two options again."
    elif result.verdict is Verdict.rent:
        summary = (
            "Monthly affordability outweighs the longer-term factors that support buying."
            if result.affordability_gated
            else "Renting is the better fit for your current monthly budget."
        )
        next_step = "Check a lower purchase price or larger deposit before reconsidering buying."
    elif result.verdict is Verdict.buy:
        summary = "The estimated cost of buying fits your budget and the longer-term plans you entered."
        next_step = "Check rates, levies and insurance before treating the estimated monthly amount as complete."
    else:
        summary = "The figures do not support a firm choice between buying and renting."
        next_step = "Compare a lower purchase price and rent target to create a clearer monthly buffer."

    reasons = [comparison]
    if result.statement_adjusted_expenses:
        reasons.append(
            f"Your statement showed {_rand(result.unexplained_outflow)} more leaving each month than you declared, so that amount was included in living costs."
        )
    elif result.statement_debt_discrepancy:
        reasons.append(
            "Your statement appears to include debt repayments that were not entered in the questionnaire."
        )
    else:
        reasons.append(_time_horizon_reason(questionnaire.time_horizon_years))

    if len(reasons) < 3:
        reasons.append(
            "Stable work and location support a longer-term purchase."
            if questionnaire.job_city_stability
            else "Uncertainty about work or location makes a long-term purchase harder to commit to."
        )

    return ExplanationContent(
        title=_explanation_title(result.verdict),
        summary=summary,
        key_reasons=reasons,
        next_step=next_step,
    )


class CategoryReply(BaseModel):
    # Keep LLM inside taxonomy.

    category: Category
    confidence: float = Field(0.65, ge=0, le=1)


def _backoff(attempt: int) -> float:
    # Backoff with jitter.
    return BACKOFF_BASE_SECONDS * (2**attempt) + random.uniform(0, 0.5)


def _retry_delay(response: httpx.Response, attempt: int) -> float:
    # Use Retry-After if present.
    retry_after = response.headers.get("Retry-After", "")
    if retry_after.isdigit():
        return float(retry_after)
    return _backoff(attempt)


def _text_from_response(data: dict) -> str | None:
    # Support Cohere and OpenAI shapes.
    message = data.get("message")
    if message:
        parts = message.get("content") or []
        text = "".join(part.get("text", "") for part in parts)
        return text or None
    choices = data.get("choices")
    if choices:
        return choices[0].get("message", {}).get("content")
    return None


def _json_object(text: str) -> dict | None:
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match is None:
        return None
    try:
        value = json.loads(match.group(0))
    except json.JSONDecodeError:
        return None
    return value if isinstance(value, dict) else None


class LLMClient:
    def __init__(self) -> None:
        self.calls_made = 0

    @property
    def configured(self) -> bool:
        return bool(settings.llm_api_key)

    async def _chat(self, prompt: str) -> str | None:
        if not self.configured:
            return None
        if settings.llm_provider == "cohere":
            url = COHERE_CHAT_URL
        else:
            url = settings.llm_base_url.rstrip("/") + "/chat/completions"
        payload = {"model": settings.llm_model, "messages": [{"role": "user", "content": prompt}]}
        headers = {"Authorization": f"Bearer {settings.llm_api_key}"}

        for attempt in range(MAX_ATTEMPTS):
            try:
                async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
                    response = await client.post(url, json=payload, headers=headers)
            except httpx.HTTPError as exc:
                logger.warning("llm request error (attempt %d): %s", attempt + 1, exc)
                await asyncio.sleep(_backoff(attempt))
                continue

            if response.status_code == 200:
                self.calls_made += 1
                logger.info("llm call %d ok (provider=%s)", self.calls_made, settings.llm_provider)
                return _text_from_response(response.json())

            # 422 from Cohere is a transient "no valid response"; the same
            # input usually succeeds on a retry, so treat it like a rate limit.
            if response.status_code in (422, 429) or response.status_code >= 500:
                await asyncio.sleep(_retry_delay(response, attempt))
                continue

            logger.warning("llm request rejected: %d %s", response.status_code, response.text[:200])
            return None
        return None

    async def classify_description(self, description: str) -> CategoryReply | None:
        # Last classifier tier.
        text = await self._chat(CLASSIFY_PROMPT.format(description=description, taxonomy=TAXONOMY))
        if text is None:
            return None
        data = _json_object(text)
        if data is None:
            return None
        try:
            return CategoryReply.model_validate(data)
        except ValidationError:
            return None

    async def explain(
        self, result: ScoringResult, questionnaire: QuestionnaireCreate
    ) -> ExplanationContent | None:
        difference = result.money_left_difference
        advantage = (
            f"buying leaves {_rand(difference)} more each month"
            if difference >= 0
            else f"renting leaves {_rand(difference)} more each month"
        )
        prompt = EXPLAIN_PROMPT.format(
            verdict=result.verdict.value,
            title=_explanation_title(result.verdict),
            buy_position=_cash_position(result.buy_money_left),
            rent_position=_cash_position(result.rent_money_left),
            advantage=advantage,
            payment=_rand(result.bond.monthly_payment),
            maintenance=_rand(result.maintenance_provision),
            price=_rand(result.bond.deposit + result.bond.principal),
            deposit=_rand(result.bond.deposit),
            debt=_rand(result.total_monthly_debt),
            living=_rand(result.effective_living_expenses),
            years=questionnaire.time_horizon_years,
            stable="yes" if questionnaire.job_city_stability else "no",
            risk=questionnaire.risk_appetite,
            living_adjusted="yes" if result.statement_adjusted_expenses else "no",
            unexplained=_rand(result.unexplained_outflow),
            debt_discrepancy="yes" if result.statement_debt_discrepancy else "no",
            gated="yes" if result.affordability_gated else "no",
        )
        text = await self._chat(prompt)
        if text is None:
            return None
        data = _json_object(text)
        if data is None:
            return None
        model_copy = " ".join([str(data.get("summary", "")), *map(str, data.get("key_reasons", []))])
        allowed_amounts = {
            _rand(result.buy_money_left),
            _rand(result.rent_money_left),
            _rand(result.money_left_difference),
            _rand(result.bond.monthly_payment),
            _rand(result.maintenance_provision),
            _rand(result.bond.deposit + result.bond.principal),
            _rand(result.bond.deposit),
            _rand(result.total_monthly_debt),
            _rand(result.effective_living_expenses),
            _rand(result.unexplained_outflow),
        }
        mentioned_amounts = re.findall(r"R\s+\d[\d ]*", model_copy)
        if any(amount.rstrip() not in allowed_amounts for amount in mentioned_amounts):
            return None
        summary = str(data.get("summary", "")).strip()
        reasons = [
            str(reason).strip() for reason in data.get("key_reasons", []) if str(reason).strip()
        ]
        if not summary or not reasons:
            return None

        # The heading and the next step stay application-controlled: the model
        # only supplies the summary and the reasons, so it cannot invent a
        # verdict heading or push an action of its own.
        deterministic = build_fallback_explanation(result, questionnaire)
        return ExplanationContent(
            title=deterministic.title,
            summary=summary,
            key_reasons=reasons,
            next_step=deterministic.next_step,
        )
