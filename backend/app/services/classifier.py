# Transaction classifier
# Tiers run in order

import asyncio
import json
import re
from collections import Counter
from pathlib import Path

from app.models.transaction import (
    Category,
    ClassifiedTransaction,
    ExtractedTransaction,
    SourceTier,
)

RULES_PATH = Path(__file__).resolve().parent.parent / "rules" / "category_rules.json"

# Reference thresholds
DICT_ACCEPT_SCORE = 0.5      # Keep merchant hits at this score
LOW_CONFIDENCE = 0.6         # Try MCC and keywords below this
LLM_THRESHOLD = 0.55         # Try LLM below this

SUBSTRING_MIN_LENGTH = 4     # Avoid tiny refs
FUZZY_MIN_JACCARD = 0.4      # Minimum token overlap
MCC_CONFIDENCE = 0.75

# LLM fallback calls allowed at once
LLM_CONCURRENCY = 8

# Distinct descriptions sent to the LLM per statement, to spare the quota
LLM_FALLBACK_LIMIT = 8


def normalise(text: str) -> str:
    # Clean text for matching
    cleaned = re.sub(r"[^A-Z0-9 ]", " ", (text or "").upper())
    return re.sub(r"\s+", " ", cleaned).strip()


def tokenise(text: str) -> set[str]:
    # Ignore tiny tokens
    return {t for t in normalise(text).split(" ") if len(t) > 2}


def load_rules(path: Path = RULES_PATH) -> dict:
    # Load rules once
    raw = json.loads(path.read_text(encoding="utf-8"))
    references = [
        (normalise(ref), tokenise(ref), Category(merchant["category"]))
        for merchant in raw["merchants"].values()
        for ref in merchant["known_references"]
    ]
    mcc = {int(code): Category(cat) for code, cat in raw["mcc"].items()}
    keywords = [
        (re.compile(rule["pattern"], re.IGNORECASE), Category(rule["category"]), rule["confidence"])
        for rule in raw["keywords"]
    ]
    return {"references": references, "mcc": mcc, "keywords": keywords}


def _match_reference(description: str, rules: dict) -> tuple[Category, float, SourceTier] | None:
    # Best known merchant
    norm = normalise(description)
    tokens = tokenise(description)
    best = None

    for ref, ref_tokens, category in rules["references"]:
        if norm == ref:
            return category, 1.0, SourceTier.exact

        candidate = None
        if len(ref) >= SUBSTRING_MIN_LENGTH and norm.startswith(ref):
            # Extra text after merchant
            candidate = (category, 0.95, SourceTier.prefix)
        elif len(ref) >= SUBSTRING_MIN_LENGTH and ref in norm:
            candidate = (category, 0.85, SourceTier.prefix)
        elif len(norm) >= SUBSTRING_MIN_LENGTH and ref.startswith(norm):
            # Short row, long known ref
            candidate = (category, 0.85, SourceTier.reverse_prefix)
        elif tokens and ref_tokens:
            overlap = len(tokens & ref_tokens) / len(tokens | ref_tokens)
            if overlap > FUZZY_MIN_JACCARD:
                candidate = (category, round(overlap, 3), SourceTier.fuzzy)

        if candidate and (best is None or candidate[1] > best[1]):
            best = candidate
    return best


def _match_keywords(description: str, rules: dict) -> tuple[Category, float, SourceTier] | None:
    for pattern, category, confidence in rules["keywords"]:
        if pattern.search(description or ""):
            return category, confidence, SourceTier.keyword
    return None


def _match_rules(
    txn: ExtractedTransaction, rules: dict
) -> tuple[Category, float, SourceTier]:
    # Three local tiers, no network
    category, confidence, tier = Category.uncategorised, 0.0, SourceTier.unmatched

    # 1 Merchant rules
    ref_hit = _match_reference(txn.description, rules)
    if ref_hit and ref_hit[1] >= DICT_ACCEPT_SCORE:
        category, confidence, tier = ref_hit

    # 2 MCC rules
    if confidence < LOW_CONFIDENCE and txn.mcc is not None and txn.mcc in rules["mcc"]:
        if MCC_CONFIDENCE > confidence:
            category, confidence, tier = rules["mcc"][txn.mcc], MCC_CONFIDENCE, SourceTier.mcc

    # 3 Keyword rules
    if confidence < LOW_CONFIDENCE:
        kw_hit = _match_keywords(txn.description, rules)
        if kw_hit and kw_hit[1] > confidence:
            category, confidence, tier = kw_hit

    return category, confidence, tier


async def classify_transaction(
    txn: ExtractedTransaction, rules: dict, llm=None
) -> ClassifiedTransaction:
    # Credits skip spending classification
    if txn.is_credit:
        return ClassifiedTransaction(
            **txn.model_dump(),
            category=Category.income,
            confidence=1.0,
            source_tier=SourceTier.credit,
        )

    category, confidence, tier = _match_rules(txn, rules)

    # 4 LLM fallback
    if confidence < LLM_THRESHOLD and llm is not None:
        reply = await llm.classify_description(txn.description)
        if reply is not None:
            category, confidence, tier = reply.category, reply.confidence, SourceTier.llm_fallback

    return ClassifiedTransaction(
        **txn.model_dump(), category=category, confidence=confidence, source_tier=tier
    )


async def _llm_categories(
    descriptions: list[str], llm
) -> dict[str, tuple[Category, float, SourceTier]]:
    # One call per distinct description, with several in flight
    gate = asyncio.Semaphore(LLM_CONCURRENCY)

    async def ask(description: str):
        async with gate:
            return description, await llm.classify_description(description)

    replies = await asyncio.gather(*(ask(text) for text in descriptions))
    return {
        description: (reply.category, reply.confidence, SourceTier.llm_fallback)
        for description, reply in replies
        if reply is not None
    }


CREDIT_HIT = (Category.income, 1.0, SourceTier.credit)


async def classify_batch(
    transactions: list[ExtractedTransaction], rules: dict, llm=None
) -> list[ClassifiedTransaction]:
    # Credits skip the classifier
    matched = [
        CREDIT_HIT if txn.is_credit else _match_rules(txn, rules) for txn in transactions
    ]

    # Share LLM work across rows with the same cleaned description
    if llm is not None:
        unresolved = {
            normalise(txn.description)
            for txn, (_, confidence, _) in zip(transactions, matched)
            if not txn.is_credit and confidence < LLM_THRESHOLD
        }
        if unresolved:
            # Cap the calls; anything past the limit keeps its local result, still fully counted
            capped = sorted(unresolved)[:LLM_FALLBACK_LIMIT]
            replies = await _llm_categories(capped, llm)
            matched = [
                hit if txn.is_credit else replies.get(normalise(txn.description), hit)
                for txn, hit in zip(transactions, matched)
            ]

    classified = [
        ClassifiedTransaction(
            **txn.model_dump(), category=category, confidence=confidence, source_tier=tier
        )
        for txn, (category, confidence, tier) in zip(transactions, matched)
    ]

    # Mark repeated descriptions
    counts = Counter(normalise(txn.description) for txn in transactions)
    for txn in classified:
        txn.recurring = counts[normalise(txn.description)] > 1
    return classified


def totals_by_category(transactions: list[ClassifiedTransaction]) -> dict[Category, float]:
    # Stable chart totals
    totals = {category: 0.0 for category in Category}
    for txn in transactions:
        if txn.is_credit:
            continue
        totals[txn.category] += abs(txn.amount)
    return {category: round(total, 2) for category, total in totals.items()}
