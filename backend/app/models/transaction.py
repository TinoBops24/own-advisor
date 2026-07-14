# Transaction models

from datetime import date
from enum import Enum

from pydantic import BaseModel, Field


class Category(str, Enum):
    # Fixed category list
    # Credits use the income category

    income = "income"
    housing_cost = "housing_cost"
    transport = "transport"
    debt_servicing = "debt_servicing"
    essential_living = "essential_living"
    non_essential = "non_essential"
    savings_transfer = "savings_transfer"
    uncategorised = "uncategorised"


class SourceTier(str, Enum):
    # Classifier tier

    credit = "credit"
    exact = "exact"
    prefix = "prefix"
    reverse_prefix = "reverse_prefix"
    fuzzy = "fuzzy"
    mcc = "mcc"
    keyword = "keyword"
    llm_fallback = "llm_fallback"
    unmatched = "unmatched"


class ExtractedTransaction(BaseModel):
    # Raw statement row

    description: str = Field(..., min_length=1)
    amount: float
    mcc: int | None = None
    date: str | None = None
    # True for credits, false for debits
    is_credit: bool = False


class ClassifiedTransaction(ExtractedTransaction):
    # Classified statement row
    # Repeated in upload only

    category: Category
    confidence: float = Field(..., ge=0, le=1)
    source_tier: SourceTier
    recurring: bool = False


class StatementProfile(BaseModel):
    # Monthly profile of the uploaded statement
    # Debits feed spend; credits feed income

    # Header period when available, otherwise the rows we read
    period_start: date | None = None
    period_end: date | None = None
    # Days covered by extracted rows
    days_covered: int = 0
    # False when dates use a synthetic year
    year_known: bool = False
    # True when the stated period is longer than extracted rows
    truncated: bool = False
    months_seen: int
    complete_months: int
    dated_share: float = Field(..., ge=0, le=1)
    classified_share: float = Field(..., ge=0, le=1)
    # True when the statement can adjust affordability
    reliable: bool
    # Outflow over the period read, excluding savings transfers
    outflow_in_period: float = 0.0
    # Total credits for the period
    income_in_period: float = 0.0
    # Median monthly credits, for checking only
    typical_monthly_income: float | None = None
    # Median monthly amounts across complete months
    # Total outflow feeds the affordability reconciliation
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
    # Uploaded rows

    session_id: str
    transactions: list[ExtractedTransaction]
