# Transaction models.

from datetime import date
from enum import Enum

from pydantic import BaseModel, Field


class Category(str, Enum):
    # Fixed category list.

    housing_cost = "housing_cost"
    transport = "transport"
    debt_servicing = "debt_servicing"
    essential_living = "essential_living"
    non_essential = "non_essential"
    savings_transfer = "savings_transfer"
    uncategorised = "uncategorised"


class SourceTier(str, Enum):
    # Classifier tier.

    exact = "exact"
    prefix = "prefix"
    reverse_prefix = "reverse_prefix"
    fuzzy = "fuzzy"
    mcc = "mcc"
    keyword = "keyword"
    llm_fallback = "llm_fallback"
    unmatched = "unmatched"


class ExtractedTransaction(BaseModel):
    # Raw statement row.

    description: str = Field(..., min_length=1)
    amount: float
    mcc: int | None = None
    date: str | None = None
    # True for money in (credits); False for money out (debits).
    is_credit: bool = False


class ClassifiedTransaction(ExtractedTransaction):
    # Classified statement row.
    # Repeated in upload only.

    category: Category
    confidence: float = Field(..., ge=0, le=1)
    source_tier: SourceTier
    recurring: bool = False


class StatementProfile(BaseModel):
    # Deterministic monthly profile of the uploaded statement.
    # Debit rows only; credits are money in.

    # The period the statement covers: taken from its header when stated,
    # otherwise the span of the rows we read.
    period_start: date | None = None
    period_end: date | None = None
    # Days actually covered by the extracted rows, which is what the profile
    # is computed from.
    days_covered: int = 0
    # False when no year appeared anywhere, so the dates carry a synthetic
    # year and must be shown without one.
    year_known: bool = False
    # True when the header states a longer period than the rows we extracted,
    # meaning pages were lost.
    truncated: bool = False
    months_seen: int
    complete_months: int
    dated_share: float = Field(..., ge=0, le=1)
    classified_share: float = Field(..., ge=0, le=1)
    # True when the statement is good enough to adjust affordability: at least
    # one complete month, mostly dated, not truncated. Classification quality
    # is deliberately not part of this.
    reliable: bool
    # Every rand that left the account over the period we read, excluding
    # savings transfers. Shown even when coverage is too short for a monthly
    # figure, so a partial statement still tells the user something.
    outflow_in_period: float = 0.0
    # Median monthly amounts across complete months. None without a
    # complete month; the comparison is advisory-only in that case.
    # Total outflow is what the affordability reconciliation uses.
    typical_total_outflow: float | None = None
    typical_living_spend: float | None = None
    typical_housing_spend: float | None = None
    typical_debt_spend: float | None = None
    typical_savings_transfers: float | None = None
    typical_unclassified_spend: float | None = None


class ClassifyRequest(BaseModel):
    session_id: str


class ClassifyResponse(BaseModel):
    session_id: str
    transactions: list[ClassifiedTransaction]
    totals_by_category: dict[Category, float]


class UploadResponse(BaseModel):
    # Uploaded rows.

    session_id: str
    transactions: list[ExtractedTransaction]
