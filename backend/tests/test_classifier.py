# Hand-labelled classifier tests.
# Fails below 85 percent.

import asyncio

from app.models.transaction import Category, ExtractedTransaction, SourceTier
from app.services.classifier import (
    classify_batch,
    classify_transaction,
    load_rules,
    totals_by_category,
)

RULES = load_rules()

LABELLED_CASES = [
    # Exact.
    ("GAUTRAIN", None, Category.transport),
    ("VALR", None, Category.savings_transfer),
    ("NETFLIX", None, Category.non_essential),
    ("ESKOM", None, Category.housing_cost),
    ("EE-TFSA", None, Category.savings_transfer),
    # Merchant with extra text.
    ("ENGEN AIRPORT MOTORS     00000", None, Category.transport),
    ("SHELL SANDHURST          Johan", None, Category.transport),
    ("UBER *TRIP HELP.UBER.COM", None, Category.transport),
    ("BOLT.EU/O/2406150907", None, Category.transport),
    ("SANRAL ETOLL SETTLEMENT", None, Category.transport),
    ("NEDBHL 80039505165001250617", None, Category.debt_servicing),
    ("SA HOME LOANS 88112233", None, Category.debt_servicing),
    ("WESBANK VEH 0123456789", None, Category.debt_servicing),
    ("CHECKERS SIXTY60 SANDTON", None, Category.non_essential),
    ("PnP Crp Victorypark      VISCT", None, Category.non_essential),
    ("WOOLWORTHS               JOHAN", None, Category.non_essential),
    ("SPOTIFY P2E5D8", None, Category.non_essential),
    ("TAKEALOT.COM JHB", None, Category.non_essential),
    ("MULTICHOICE SUBSCRIPTION", None, Category.non_essential),
    ("LEVIES TROON", None, Category.housing_cost),
    ("ESKOM PREPAID KRUGERSDORP", None, Category.housing_cost),
    ("PP*franc Group5223630003629767", None, Category.savings_transfer),
    ("ALLAN GRAY INV DEBIT", None, Category.savings_transfer),
    # Short row.
    ("NEDBANK HOME", None, Category.debt_servicing),
    # Fuzzy.
    ("COJ PARKHURST", None, Category.housing_cost),
    ("JOHANNESBURG CITY MUNIC ACC", None, Category.housing_cost),
    # MCC fallback.
    ("MEGA MART SANDTON", 5411, Category.non_essential),
    ("PARKADE LEVEL 3", 7523, Category.transport),
    # Keyword fallback.
    ("FINANCE CHARGE", None, Category.debt_servicing),
    ("PERSONAL LOAN REPAYMENT", None, Category.debt_servicing),
    ("PETROL WORLD BRAKPAN", None, Category.transport),
    ("SEATTLE COFFEE CO", None, Category.non_essential),
    ("AIRBNB * HMSZ4P82X8", None, Category.non_essential),
    ("RENT PAYMENT JULY", None, Category.housing_cost),
    ("MUNICIPALITY OF EKURHULENI", None, Category.housing_cost),
    ("32 DAY NOTICE TRANSFER", None, Category.savings_transfer),
    ("TOPUP", None, Category.savings_transfer),
    # No match.
    ("XJ7 CONSULTING", None, Category.uncategorised),
]


def _classify(description: str, mcc: int | None = None):
    txn = ExtractedTransaction(description=description, amount=-100.0, mcc=mcc)
    return asyncio.run(classify_transaction(txn, RULES))


def test_accuracy_against_hand_labelled_cases():
    correct = 0
    misses = []
    for description, mcc, expected in LABELLED_CASES:
        result = _classify(description, mcc)
        if result.category is expected:
            correct += 1
        else:
            misses.append(f"{description!r}: got {result.category.value}, wanted {expected.value}")
    accuracy = correct / len(LABELLED_CASES)
    print(f"\nclassifier accuracy: {accuracy:.1%} ({correct}/{len(LABELLED_CASES)})")
    assert accuracy >= 0.85, "accuracy below 85 percent:\n" + "\n".join(misses)


def test_exact_match_has_full_confidence():
    result = _classify("GAUTRAIN")
    assert result.source_tier is SourceTier.exact
    assert result.confidence == 1.0


def test_prefix_match_survives_branch_noise():
    result = _classify("ENGEN AIRPORT MOTORS     00000")
    assert result.source_tier is SourceTier.prefix
    assert result.category is Category.transport


def test_reverse_prefix_match_catches_truncated_rows():
    result = _classify("NEDBANK HOME")
    assert result.source_tier is SourceTier.reverse_prefix
    assert result.category is Category.debt_servicing


def test_fuzzy_match_catches_token_overlap():
    result = _classify("COJ PARKHURST")
    assert result.source_tier is SourceTier.fuzzy
    assert result.category is Category.housing_cost


def test_mcc_used_when_reference_unknown():
    result = _classify("MEGA MART SANDTON", mcc=5411)
    assert result.source_tier is SourceTier.mcc
    assert result.category is Category.non_essential


def test_keyword_is_the_last_deterministic_tier():
    result = _classify("FINANCE CHARGE")
    assert result.source_tier is SourceTier.keyword
    assert result.category is Category.debt_servicing


def test_unmatched_row_stays_uncategorised():
    result = _classify("XJ7 CONSULTING")
    assert result.source_tier is SourceTier.unmatched
    assert result.category is Category.uncategorised
    assert result.confidence == 0.0


def test_recurrence_flags_repeated_descriptions():
    txns = [
        ExtractedTransaction(description="NEDBHL 80039505165001250617", amount=-9500.0),
        ExtractedTransaction(description="NEDBHL 80039505165001250617", amount=-9500.0),
        ExtractedTransaction(description="SEATTLE COFFEE CO", amount=-45.0),
    ]
    classified = asyncio.run(classify_batch(txns, RULES))
    assert classified[0].recurring is True
    assert classified[1].recurring is True
    assert classified[2].recurring is False


def test_totals_sum_absolute_amounts_per_category():
    txns = [
        ExtractedTransaction(description="GAUTRAIN", amount=-120.0),
        ExtractedTransaction(description="UBER *TRIP HELP.UBER.COM", amount=-80.0),
        ExtractedTransaction(description="NETFLIX", amount=-199.0),
    ]
    classified = asyncio.run(classify_batch(txns, RULES))
    totals = totals_by_category(classified)
    assert totals[Category.transport] == 200.0
    assert totals[Category.non_essential] == 199.0
    assert totals[Category.uncategorised] == 0.0
