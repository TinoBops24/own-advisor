# Statement monthly profile
# Debit rows only here; credits are money in

from datetime import date, timedelta
from math import ceil
from statistics import median

from app.models.transaction import Category, ClassifiedTransaction, StatementProfile
from app.services.dates import SYNTHETIC_BASE_YEAR, parse_statement_dates

# Invented thresholds, see README
# A statement adjusts affordability with one full 30-day window,
# mostly dated rows, and no truncation
# Reliability compares total outflow to declared outflow
WINDOW_DAYS = 30
MIN_COMPLETE_MONTHS = 1
MIN_DATED_SHARE = 0.8

# Invented rule
# A much longer stated period usually means extraction missed pages
TRUNCATION_TOLERANCE_DAYS = 7

# Transactions can post a few days after the statement cutoff
PERIOD_EDGE_TOLERANCE_DAYS = 3

# Fold a short month-end tail into the last window
REMAINDER_FOLD_DAYS = 3

LIVING_CATEGORIES = frozenset(
    {Category.essential_living, Category.transport, Category.non_essential}
)

# Exclude savings transfers so saving is not treated as spending
# Income is excluded from outflow
NON_OUTFLOW_CATEGORIES = frozenset({Category.savings_transfer, Category.income})
OUTFLOW_CATEGORIES = frozenset(
    category for category in Category if category not in NON_OUTFLOW_CATEGORIES
)


def _window_index(day: date, anchor: date, complete: int, span_days: int) -> int | None:
    # Keep 31-day statements in one window
    index = (day - anchor).days // WINDOW_DAYS
    if index == complete and span_days % WINDOW_DAYS <= REMAINDER_FOLD_DAYS:
        index = complete - 1
    return index if 0 <= index < complete else None


def _complete_windows(
    dated: list[tuple[ClassifiedTransaction, date]],
    anchor: date,
    span_days: int,
) -> tuple[int, list[dict[Category, float]], int]:
    # Use the trusted statement period for windowing
    complete = span_days // WINDOW_DAYS
    windows: list[dict[Category, float]] = [{} for _ in range(complete)]
    for txn, day in dated:
        index = _window_index(day, anchor, complete, span_days)
        if index is not None:
            window = windows[index]
            window[txn.category] = window.get(txn.category, 0.0) + abs(txn.amount)
    return ceil(span_days / WINDOW_DAYS), windows, complete


def _typical(windows: list[dict[Category, float]], *categories: Category) -> float | None:
    if not windows:
        return None
    # Zero-fill gaps so the median is fair
    per_window = [sum(w.get(c, 0.0) for c in categories) for w in windows]
    return round(median(per_window), 2)


def _typical_income(
    credits: list[tuple[ClassifiedTransaction, date]],
    anchor: date | None,
    complete: int,
    span_days: int,
) -> float | None:
    # Bucket credits into the statement windows
    if anchor is None or complete == 0:
        return None
    per_window = [0.0] * complete
    for txn, day in credits:
        index = _window_index(day, anchor, complete, span_days)
        if index is not None:
            per_window[index] += abs(txn.amount)
    return round(median(per_window), 2)


def _period_contains_rows(
    period_start: date | None,
    period_end: date | None,
    observed_start: date | None,
    observed_end: date | None,
) -> bool:
    # Nothing to check without a header period or dated rows
    if period_start is None or period_end is None:
        return True
    if observed_start is None or observed_end is None:
        return True
    return (
        observed_start >= period_start - timedelta(days=PERIOD_EDGE_TOLERANCE_DAYS)
        and observed_end <= period_end + timedelta(days=PERIOD_EDGE_TOLERANCE_DAYS)
    )


def build_profile(
    transactions: list[ClassifiedTransaction],
    period_start: date | None = None,
    period_end: date | None = None,
) -> StatementProfile | None:
    # Debits are spend; credits are income
    # Header dates are used when present
    # Parse all row dates together for year inference
    dates = parse_statement_dates([txn.date for txn in transactions])

    debits = [txn for txn in transactions if not txn.is_credit]
    total_spend = sum(abs(txn.amount) for txn in debits)
    if total_spend == 0:
        return None

    classified_spend = sum(
        abs(txn.amount) for txn in debits if txn.category is not Category.uncategorised
    )
    dated = [
        (txn, day) for txn, day in zip(transactions, dates) if day is not None and not txn.is_credit
    ]
    dated_credits = [
        (txn, day) for txn, day in zip(transactions, dates) if day is not None and txn.is_credit
    ]
    dated_spend = sum(abs(txn.amount) for txn, _ in dated)

    dated_share = dated_spend / total_spend
    classified_share = classified_spend / total_spend

    # Credits can extend the observed period
    all_days = [day for _, day in dated] + [day for _, day in dated_credits]
    observed_start = min(all_days, default=None)
    observed_end = max(all_days, default=None)
    rows_days = (observed_end - observed_start).days + 1 if observed_start else 0

    # Reject header periods that do not contain the rows
    if not _period_contains_rows(period_start, period_end, observed_start, observed_end):
        period_start = period_end = None

    stated_days = (
        (period_end - period_start).days + 1
        if period_start is not None and period_end is not None
        else None
    )
    # Missing rows make the statement look truncated
    truncated = stated_days is not None and stated_days - rows_days > TRUNCATION_TOLERANCE_DAYS

    # Trust the header only when it matches the rows
    trust_header = stated_days is not None and not truncated
    anchor = period_start if trust_header else observed_start
    days_covered = stated_days if trust_header else rows_days

    months_seen, windows, complete = (
        _complete_windows(dated, anchor, days_covered) if anchor is not None else (0, [], 0)
    )

    # Only mark the year as real when the statement gave us one
    year_known = period_start is not None or (
        observed_start is not None and observed_start.year != SYNTHETIC_BASE_YEAR
    )

    # Total outflow for the period we could read
    outflow_in_period = sum(
        abs(txn.amount) for txn in debits if txn.category in OUTFLOW_CATEGORIES
    )
    # Total credits for the period
    income_in_period = sum(abs(txn.amount) for txn in transactions if txn.is_credit)

    return StatementProfile(
        period_start=(period_start or observed_start),
        period_end=(period_end or observed_end),
        days_covered=days_covered,
        year_known=year_known,
        truncated=truncated,
        months_seen=months_seen,
        complete_months=len(windows),
        dated_share=round(dated_share, 3),
        classified_share=round(classified_share, 3),
        reliable=(
            len(windows) >= MIN_COMPLETE_MONTHS
            and dated_share >= MIN_DATED_SHARE
            and not truncated
        ),
        outflow_in_period=round(outflow_in_period, 2),
        income_in_period=round(income_in_period, 2),
        typical_monthly_income=_typical_income(dated_credits, anchor, complete, days_covered),
        typical_total_outflow=_typical(windows, *OUTFLOW_CATEGORIES),
        typical_living_spend=_typical(windows, *LIVING_CATEGORIES),
        typical_housing_spend=_typical(windows, Category.housing_cost),
        typical_debt_spend=_typical(windows, Category.debt_servicing),
        typical_savings_transfers=_typical(windows, Category.savings_transfer),
        typical_unclassified_spend=_typical(windows, Category.uncategorised),
    )
