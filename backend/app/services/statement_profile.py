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
# Classification is not a gate; this compares total outflow to what was declared
WINDOW_DAYS = 30
MIN_COMPLETE_MONTHS = 1
MIN_DATED_SHARE = 0.8

# Invented rule
# A much longer stated period usually means extraction missed pages
TRUNCATION_TOLERANCE_DAYS = 7

# Transactions can post a few days after the statement cutoff
PERIOD_EDGE_TOLERANCE_DAYS = 3

LIVING_CATEGORIES = frozenset(
    {Category.essential_living, Category.transport, Category.non_essential}
)

# Exclude savings transfers so saving is not treated as spending
OUTFLOW_CATEGORIES = frozenset(
    category for category in Category if category is not Category.savings_transfer
)


def _complete_windows(
    dated: list[tuple[ClassifiedTransaction, date]],
) -> tuple[int, list[dict[Category, float]]]:
    # Statements use rolling cycles, so count full 30-day windows from the first row
    if not dated:
        return 0, []
    first = min(day for _, day in dated)
    span_days = (max(day for _, day in dated) - first).days + 1
    complete = span_days // WINDOW_DAYS
    windows: list[dict[Category, float]] = [{} for _ in range(complete)]
    for txn, day in dated:
        index = (day - first).days // WINDOW_DAYS
        if index < complete:
            window = windows[index]
            window[txn.category] = window.get(txn.category, 0.0) + abs(txn.amount)
    return ceil(span_days / WINDOW_DAYS), windows


def _typical(windows: list[dict[Category, float]], *categories: Category) -> float | None:
    if not windows:
        return None
    # Zero-fill gaps so the median is fair
    per_window = [sum(w.get(c, 0.0) for c in categories) for w in windows]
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
    # Debit rows only; credits are money in
    # period_start/end come from the header when present
    debits = [txn for txn in transactions if not txn.is_credit]
    total_spend = sum(abs(txn.amount) for txn in debits)
    if total_spend == 0:
        return None

    dates = parse_statement_dates([txn.date for txn in debits])
    classified_spend = sum(
        abs(txn.amount) for txn in debits if txn.category is not Category.uncategorised
    )
    dated = [(txn, day) for txn, day in zip(debits, dates) if day is not None]
    dated_spend = sum(abs(txn.amount) for txn, _ in dated)

    months_seen, windows = _complete_windows(dated)
    dated_share = dated_spend / total_spend
    classified_share = classified_spend / total_spend

    # Coverage comes from rows read, not the header
    observed_start = min((day for _, day in dated), default=None)
    observed_end = max((day for _, day in dated), default=None)
    days_covered = (observed_end - observed_start).days + 1 if observed_start else 0

    # Reject header periods that do not contain the rows
    if not _period_contains_rows(period_start, period_end, observed_start, observed_end):
        period_start = period_end = None

    stated_days = (
        (period_end - period_start).days + 1
        if period_start is not None and period_end is not None
        else None
    )
    truncated = stated_days is not None and stated_days - days_covered > TRUNCATION_TOLERANCE_DAYS

    # Only mark the year as real when the statement gave us one
    year_known = period_start is not None or (
        observed_start is not None and observed_start.year != SYNTHETIC_BASE_YEAR
    )

    # Total outflow for the period we could read
    outflow_in_period = sum(
        abs(txn.amount) for txn in debits if txn.category in OUTFLOW_CATEGORIES
    )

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
        typical_total_outflow=_typical(windows, *OUTFLOW_CATEGORIES),
        typical_living_spend=_typical(windows, *LIVING_CATEGORIES),
        typical_housing_spend=_typical(windows, Category.housing_cost),
        typical_debt_spend=_typical(windows, Category.debt_servicing),
        typical_savings_transfers=_typical(windows, Category.savings_transfer),
        typical_unclassified_spend=_typical(windows, Category.uncategorised),
    )
