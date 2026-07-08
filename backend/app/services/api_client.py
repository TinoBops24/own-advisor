# LLM client.
# Returns None on failure.

import asyncio
import json
import logging
import random
import re

import httpx
from pydantic import BaseModel, Field, ValidationError

from app.config import settings
from app.models.scoring import ScoringResult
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
- non_essential: dining, retail, subscriptions, entertainment, travel, groceries
- savings_transfer: investments, brokerage, crypto, savings deposits
- uncategorised: cannot tell"""

EXPLAIN_PROMPT = """You are explaining a buy-versus-rent assessment to a South African user.

The verdict below was computed by a deterministic scoring engine. Do not
change it, do not add figures of your own, and do not give advice beyond
narrating these numbers.

Verdict: {verdict}
Composite score: {composite} out of 100 (above 55 means buy, below 45 means rent, between is marginal)
Factor scores out of 100: {factors}
Estimated monthly bond payment: R{payment:,.2f} at {rate}% over {term} years
Deposit: R{deposit:,.2f} on a purchase price of R{price:,.2f}
Total monthly debt service: R{debt:,.2f} ({ratio:.0%} of gross income)
Bond payment minus stated rent budget: R{gap:,.2f}

Write one short paragraph, at most 120 words, explaining the verdict in plain English."""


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

            if response.status_code == 429 or response.status_code >= 500:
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
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match is None:
            return None
        try:
            return CategoryReply.model_validate(json.loads(match.group(0)))
        except (json.JSONDecodeError, ValidationError):
            return None

    async def explain(self, result: ScoringResult) -> str | None:
        # Explain the stored score.
        prompt = EXPLAIN_PROMPT.format(
            verdict=result.verdict.value,
            composite=result.composite_score,
            factors=result.factor_scores.model_dump(),
            payment=result.bond.monthly_payment,
            rate=result.bond.annual_rate,
            term=result.bond.term_years,
            deposit=result.bond.deposit,
            price=result.bond.deposit + result.bond.principal,
            debt=result.monthly_debt_service,
            ratio=result.debt_service_ratio,
            gap=result.rent_vs_bond_gap,
        )
        text = await self._chat(prompt)
        return text.strip() if text else None
