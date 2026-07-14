# LLM client
# Returns None on failure; the calculation does not depend on it

import asyncio
import json
import logging
import random
import re

import httpx
from pydantic import BaseModel, Field, ValidationError, field_validator

from app.config import settings
from app.models.questionnaire import QuestionnaireCreate
from app.models.scoring import ExplanationContent, IncomeCheck, ScoringResult, Verdict
from app.models.transaction import Category, StatementProfile

logger = logging.getLogger(__name__)

MAX_ATTEMPTS = 3
BACKOFF_BASE_SECONDS = 1.0
# A one-line classification should return fast
REQUEST_TIMEOUT_SECONDS = 12.0

COHERE_CHAT_URL = "https://api.cohere.com/v2/chat"

# The LLM only classifies debits
TAXONOMY = ", ".join(c.value for c in Category if c is not Category.income)
# LLM prompt for recommendation explanations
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

EXPLAIN_PROMPT = """You are a financial advisor with more than twenty years of experience guiding South African first-time home buyers. Explain a calculated buy-or-rent result the way you would across the desk from a client: direct, specific to their numbers, and alert to the things an inexperienced buyer would not think to ask.

The calculation is final. Do not change the recommendation, invent rand amounts, predict property growth, discuss specific products or providers, or imply loan approval.

Use direct, ordinary language. Explain the financial consequence before the scoring mechanics. Do not use the terms composite score, factor score, threshold, affordability gate, disposable income score, verdict, or risk appetite. Avoid filler, motivational language, metaphors, and repeated conclusions.

Return ONLY valid JSON in this exact shape:
{{"summary": "one or two short sentences", "key_reasons": ["reason one", "reason two"]}}

Rules:
- summary: at most 60 words; state what the result means once.
- key_reasons: three or four items; at most 35 words each; lead with the monthly buying-versus-renting comparison.
- Include at least one observation an experienced advisor would raise beyond restating the result, chosen only where this client's data supports it. Examples of the kind of thinking expected:
  * A deposit that consumes all or nearly all savings leaves no emergency fund for the first year of ownership.
  * Once-off transfer, bond registration and moving costs are hard to recover over a short planned stay.
  * A bond repayment this large relative to income is exposed to interest-rate increases; renting carries no such exposure but no equity either.
  * Debt that is nearly paid off will free up cash shortly, which can change this comparison within a year or two.
  * Money out on the statement well above what was declared suggests spending is not fully tracked, which matters more for ownership than renting.
- Qualitative professional observations are welcome; any rand amount you mention must be one supplied below, written exactly.
- The bank statement section below is authoritative. When a statement was provided, at least one key_reason must say what it showed, using its figures: what actually left the account against what was declared, and whether the money coming in backs up the stated income. Say so plainly when it simply confirmed the answers; "your statement backs up what you told us" is a real finding, not filler.
- When a statement was provided but could not be trusted, say why in one clause and that the declared answers were used instead.
- When no statement was provided, do not mention statements, uploads or bank data at all, and do not speculate about what one would have shown.
- Mention personal stability or planned stay only when it helps explain the result.
- If both options are short each month, say neither currently fits the budget.
- If renting is recommended but the renting position is still small next to the income, say plainly that a cheaper place to live would widen the monthly buffer.
- Do not use markdown.

Calculated result:
- Recommendation: {verdict}
- Required heading, supplied separately by the application: {title}
- Buying monthly position: {buy_position}
- Renting monthly position: {rent_position}
- Monthly cash-flow advantage: {advantage}
- Estimated bond repayment: {payment} at {rate:g}% over {term} years
- Estimated maintenance allowance: {maintenance}
- Purchase price: {price}
- Deposit: {deposit}
- Savings left after paying the deposit: {savings_after_deposit}
- Monthly debt used: {debt}
- Remaining debt runway: {debt_runway}
- Monthly living costs used: {living}
- Net monthly income: {income}
- Rent budget entered: {rent_target}
- Planned stay: {years:g} years
- Expects stable work and location: {stable}
- Comfort with financial uncertainty: {risk} out of 5
- Affordability rather than the blended score determined the result: {gated}

Bank statement:
{statement_block}
"""

NO_STATEMENT_BLOCK = "- No bank statement was provided. The figures above are the client's own answers."

STATEMENT_BLOCK = """- A bank statement was provided and covers {period} ({days} days, {complete_months} full month(s)).
- Trusted enough to adjust the figures: {reliable}
- Money out in a typical month on this statement: {observed_outflow}
- Money out the client declared each month (living + debt + current housing): {declared_outflow}
- Undeclared outflow added to living costs: {unexplained}
- Statement changed living costs: {living_adjusted}
- Statement exposed debt that was never declared: {debt_discrepancy}
- Money in during a typical month on this statement: {observed_income}
- Income the client stated: {declared_income}
- What the money coming in says about the stated income: {income_verdict}
- Typical month on this statement breaks down as: living {typical_living}, housing {typical_housing}, debt {typical_debt}, transfers to savings {typical_savings}"""

UNRELIABLE_STATEMENT_BLOCK = """- A bank statement was provided but could not be trusted, so the client's own answers were used.
- Reason: {reason}
- Money out over the period that could be read: {outflow_in_period}
- Money in over the period that could be read: {income_in_period}"""

INCOME_VERDICT = {
    IncomeCheck.corroborated: (
        "the money coming in matches the income the client stated, which backs up their answer"
    ),
    IncomeCheck.below_declared: (
        "less money came into this account than the income they stated, so their salary most "
        "likely lands in another account; the stated income was still used"
    ),
    IncomeCheck.above_declared: (
        "more money came into this account than the income they stated, which usually means "
        "transfers, refunds or incoming EFTs rather than extra salary; the stated income was "
        "still used"
    ),
    IncomeCheck.not_checked: "not enough credits on the statement to check the stated income",
}


def _rand(value: float) -> str:
    return f"R {abs(round(value)):,}".replace(",", " ")


def _maybe_rand(value: float | None) -> str:
    return "not available" if value is None else _rand(value)


def _statement_facts(profile: StatementProfile | None) -> list[float]:
    # Amounts the model may quote
    if profile is None:
        return []
    values = [
        profile.outflow_in_period,
        profile.income_in_period,
        profile.typical_monthly_income,
        profile.typical_total_outflow,
        profile.typical_living_spend,
        profile.typical_housing_spend,
        profile.typical_debt_spend,
        profile.typical_savings_transfers,
    ]
    return [value for value in values if value is not None]


def _unreliable_reason(profile: StatementProfile) -> str:
    if profile.truncated:
        return "only part of the statement could be read"
    if profile.complete_months == 0:
        return f"it covers {profile.days_covered} days, too short to describe a typical month"
    return "too many transactions were undated to build a reliable monthly picture"


def _statement_period(profile: StatementProfile) -> str:
    if profile.period_start is None or profile.period_end is None:
        return "an unstated period"
    if not profile.year_known:
        return f"{profile.period_start:%d %b} to {profile.period_end:%d %b}"
    return f"{profile.period_start:%d %b %Y} to {profile.period_end:%d %b %Y}"


def _statement_block(result: ScoringResult, profile: StatementProfile | None) -> str:
    if profile is None:
        return NO_STATEMENT_BLOCK
    if not profile.reliable:
        return UNRELIABLE_STATEMENT_BLOCK.format(
            reason=_unreliable_reason(profile),
            outflow_in_period=_rand(profile.outflow_in_period),
            income_in_period=_rand(profile.income_in_period),
        )
    return STATEMENT_BLOCK.format(
        period=_statement_period(profile),
        days=profile.days_covered,
        complete_months=profile.complete_months,
        reliable="yes",
        observed_outflow=_maybe_rand(result.observed_outflow),
        declared_outflow=_rand(result.declared_outflow),
        unexplained=_rand(result.unexplained_outflow),
        living_adjusted="yes" if result.statement_adjusted_expenses else "no",
        debt_discrepancy="yes" if result.statement_debt_discrepancy else "no",
        observed_income=_maybe_rand(result.observed_income),
        declared_income=_rand(result.declared_income),
        income_verdict=INCOME_VERDICT[result.income_check],
        typical_living=_maybe_rand(profile.typical_living_spend),
        typical_housing=_maybe_rand(profile.typical_housing_spend),
        typical_debt=_maybe_rand(profile.typical_debt_spend),
        typical_savings=_maybe_rand(profile.typical_savings_transfers),
    )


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


# Below this income share, renting still wins but the buffer is thin
RENT_BUFFER_SHARE = 0.15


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
        thin_rent_buffer = (
            result.rent_money_left < RENT_BUFFER_SHARE * questionnaire.net_monthly_income
        )
        next_step = (
            "Renting is the recommended option, but it still leaves a thin monthly buffer; a cheaper place to live would give your budget more room."
            if thin_rent_buffer
            else "Check a lower purchase price or larger deposit before reconsidering buying."
        )
    elif result.verdict is Verdict.buy:
        summary = "The estimated cost of buying fits your budget and the longer-term plans you entered."
        next_step = "Check rates, levies and insurance before treating the estimated monthly amount as complete."
    else:
        summary = "The figures do not support a firm choice between buying and renting."
        next_step = "Compare a lower purchase price and rent target to create a clearer monthly buffer."

    reasons = [comparison]
    # A matching statement is still useful evidence
    if result.statement_adjusted_expenses:
        reasons.append(
            f"Your statement showed {_rand(result.unexplained_outflow)} more leaving each month than you declared, so that amount was included in living costs."
        )
    elif result.statement_debt_discrepancy:
        reasons.append(
            "Your statement appears to include debt repayments that were not entered in the questionnaire."
        )
    elif result.income_check is IncomeCheck.below_declared:
        reasons.append(
            f"Less money came into this account each month ({_maybe_rand(result.observed_income)}) than the {_rand(result.declared_income)} income you entered, so your salary is likely paid into another account. Your declared income was used."
        )
    elif result.income_check is IncomeCheck.corroborated:
        reasons.append(
            f"Your statement backs up what you entered: about {_maybe_rand(result.observed_income)} came in each month against the {_rand(result.declared_income)} you declared, and the money going out lines up with your answers."
        )
    elif result.income_check is IncomeCheck.above_declared:
        reasons.append(
            f"More money came into this account each month ({_maybe_rand(result.observed_income)}) than the {_rand(result.declared_income)} you entered, which usually means transfers, refunds or incoming EFTs rather than extra earnings. Your declared income was used."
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
    # Keep LLM replies inside the taxonomy

    category: Category
    confidence: float = Field(0.65, ge=0, le=1)

    @field_validator("category")
    @classmethod
    def _spending_only(cls, value: Category) -> Category:
        # Income is not a debit category
        if value is Category.income:
            raise ValueError("income is not a spending category")
        return value


def _backoff(attempt: int) -> float:
    # Backoff with jitter
    return BACKOFF_BASE_SECONDS * (2**attempt) + random.uniform(0, 0.5)


def _retry_delay(response: httpx.Response, attempt: int) -> float:
    # Use Retry-After when present
    retry_after = response.headers.get("Retry-After", "")
    if retry_after.isdigit():
        return float(retry_after)
    return _backoff(attempt)


def _text_from_response(data: dict) -> str | None:
    # Support Cohere and OpenAI response shapes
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
                # Avoid stray shell proxy settings
                async with httpx.AsyncClient(
                    timeout=REQUEST_TIMEOUT_SECONDS, trust_env=False
                ) as client:
                    response = await client.post(url, json=payload, headers=headers)
            except httpx.HTTPError as exc:
                logger.warning("llm request error (attempt %d): %s", attempt + 1, exc)
                await asyncio.sleep(_backoff(attempt))
                continue

            if response.status_code == 200:
                self.calls_made += 1
                logger.info("llm call %d ok (provider=%s)", self.calls_made, settings.llm_provider)
                return _text_from_response(response.json())

            # Retry Cohere 422s like rate limits
            if response.status_code in (422, 429) or response.status_code >= 500:
                await asyncio.sleep(_retry_delay(response, attempt))
                continue

            logger.warning("llm request rejected: %d %s", response.status_code, response.text[:200])
            return None
        return None

    async def classify_description(self, description: str) -> CategoryReply | None:
        # Last classifier tier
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
        self,
        result: ScoringResult,
        questionnaire: QuestionnaireCreate,
        profile: StatementProfile | None = None,
    ) -> ExplanationContent | None:
        difference = result.money_left_difference
        advantage = (
            f"buying leaves {_rand(difference)} more each month"
            if difference >= 0
            else f"renting leaves {_rand(difference)} more each month"
        )
        savings_after_deposit = max(questionnaire.liquid_savings - result.bond.deposit, 0.0)
        if result.weighted_debt_tenure_months is None:
            debt_runway = (
                "ongoing debt with no fixed end" if result.has_ongoing_debt else "no debt"
            )
        else:
            debt_runway = (
                f"about {round(result.weighted_debt_tenure_months)} months left on fixed repayments"
            )
            if result.has_ongoing_debt:
                debt_runway += ", plus ongoing debt with no fixed end"
        prompt = EXPLAIN_PROMPT.format(
            verdict=result.verdict.value,
            title=_explanation_title(result.verdict),
            buy_position=_cash_position(result.buy_money_left),
            rent_position=_cash_position(result.rent_money_left),
            advantage=advantage,
            payment=_rand(result.bond.monthly_payment),
            rate=result.bond.annual_rate,
            term=result.bond.term_years,
            maintenance=_rand(result.maintenance_provision),
            price=_rand(result.bond.deposit + result.bond.principal),
            deposit=_rand(result.bond.deposit),
            savings_after_deposit=_rand(savings_after_deposit),
            debt_runway=debt_runway,
            debt=_rand(result.total_monthly_debt),
            living=_rand(result.effective_living_expenses),
            income=_rand(questionnaire.net_monthly_income),
            rent_target=_rand(result.target_rent),
            years=questionnaire.time_horizon_years,
            stable="yes" if questionnaire.job_city_stability else "no",
            risk=questionnaire.risk_appetite,
            gated="yes" if result.affordability_gated else "no",
            statement_block=_statement_block(result, profile),
        )
        text = await self._chat(prompt)
        if text is None:
            return None
        data = _json_object(text)
        if data is None:
            return None
        model_copy = " ".join([str(data.get("summary", "")), *map(str, data.get("key_reasons", []))])
        # Amounts the model may quote
        statement_amounts = [
            result.observed_outflow,
            result.declared_outflow,
            result.observed_income,
            result.declared_income,
            *_statement_facts(profile),
        ]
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
            _rand(questionnaire.net_monthly_income),
            _rand(result.target_rent),
            _rand(savings_after_deposit),
            *(_rand(amount) for amount in statement_amounts if amount is not None),
        }
        # The model formats thousands its own way, so compare digits only
        allowed_digits = {re.sub(r"\D", "", amount) for amount in allowed_amounts}
        mentioned_digits = [
            re.sub(r"\D", "", amount) for amount in re.findall(r"R\s*[\d][\d,. ]*", model_copy)
        ]
        if any(digits and digits not in allowed_digits for digits in mentioned_digits):
            return None
        summary = str(data.get("summary", "")).strip()
        reasons = [
            str(reason).strip() for reason in data.get("key_reasons", []) if str(reason).strip()
        ]
        if not summary or not reasons:
            return None

        # Keep the heading and next step app-controlled
        deterministic = build_fallback_explanation(result, questionnaire)
        return ExplanationContent(
            title=deterministic.title,
            summary=summary,
            key_reasons=reasons,
            next_step=deterministic.next_step,
        )
