# Transaction models.

from enum import Enum

from pydantic import BaseModel, Field


class Category(str, Enum):
    # Fixed category list.

    housing_cost = "housing_cost"
    transport = "transport"
    debt_servicing = "debt_servicing"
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


class ClassifiedTransaction(ExtractedTransaction):
    # Classified statement row.
    # Repeated in upload only.

    category: Category
    confidence: float = Field(..., ge=0, le=1)
    source_tier: SourceTier
    recurring: bool = False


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
