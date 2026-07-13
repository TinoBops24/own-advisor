# Statement monthly profile.
# Debit rows only in this phase; credits are money in.

from datetime import date, timedelta
from math import ceil
from statistics import median

from app.models.transaction import Category, ClassifiedTransaction, StatementProfile
from app.services.dates import SYNTHETIC_BASE_YEAR, parse_statement_dates

# Invented thresholds, see README. The gate that lets a statement adjust
# affordability: one complete 30-day window (a single month is the statement
# people actually download) with most spend dated, and nothing truncated.
# Classification is deliberately NOT a gate: the adjustment reconciles total
# money out against what was declared, which needs no categories at all.
WINDOW_DAYS = 30
MIN_COMPLETE_MONTHS = 1
MIN_DATED_SHARE = 0.8

# Invented rule, see README. The stated period running this much longer than
# the rows we extracted means pages were lost (the extraction page cap), so
# the profile cannot be trusted to describe the whole statement.
TRUNCATION_TOLERANCE_DAYS = 7

# Rows may sit a couple of days outside a stated period (a transaction posted
# just after the cut-off). Beyond that the header match was not the statement
# period at all.
PERIOD_EDGE_TOLERANCE_DAYS = 3

LIVING_CATEGORIES = frozenset(
    {Category.essential_living, Category.transport, Category.non_essential}
)

# Money out is every debit except transfers to savings and investments: that
# money is still the user's and could be redirected to a bond, so counting it
# as spending would penalise saving. Cash withdrawals and transfers we could
# not attribute stay in, because they left the account and are not available.
OUTFLOW_CATEGORIES = frozenset(
    category for category in Category if category is not Category.savings_transfer
)


def _complete_windows(
    dated: list[tuple[ClassifiedTransaction, date]],
) -> tuple[int, list[dict[Category, float]]]:
    # Statements follow a rolling cycle, not calendar months, so coverage is
    # measured in 30-day windows from the first transaction. A window counts
    # only when the statement spans it fully, so a partial trailing stretch
    # cannot understate the typical figures. Returns (windows touched,
    # per-category totals for each complete window).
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
    # Windows without spend in the group count as zero so the median is
    # honest about irregular behaviour.
    per_window = [sum(w.get(c, 0.0) for c in categories) for w in windows]
    return round(median(per_window), 2)


def _period_contains_rows(
    period_start: date | None,
    period_end: date | None,
    observed_start: date | None,
    observed_end: date | None,
) -> bool:
    # No header period, or no dated rows to check it against: nothing to reject.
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
    # Debit rows only; credits are money in.
    # period_start/end come from the statement header when it stated one.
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

    # Coverage always comes from the rows we actually read, never the header:
    # a truncated statement would otherwise claim months it never gave us.
    observed_start = min((day for _, day in dated), default=None)
    observed_end = max((day for _, day in dated), default=None)
    days_covered = (observed_end - observed_start).days + 1 if observed_start else 0

    # A statement period has to contain the transactions the statement lists.
    # When it does not, the header match was some other date range on the page
    # (a card validity, an interest period), so it is discarded rather than
    # trusted to claim coverage or truncation.
    if not _period_contains_rows(period_start, period_end, observed_start, observed_end):
        period_start = period_end = None

    stated_days = (
        (period_end - period_start).days + 1
        if period_start is not None and period_end is not None
        else None
    )
    truncated = stated_days is not None and stated_days - days_covered > TRUNCATION_TOLERANCE_DAYS

    # A year is only real if the statement gave us one, in the header or on
    # the rows. Otherwise the dates carry a synthetic year and must not be
    # shown with it.
    year_known = period_start is not None or (
        observed_start is not None and observed_start.year != SYNTHETIC_BASE_YEAR
    )

    # Everything that left the account over the period we could read, shown
    # even when coverage is too short for a monthly figure.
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
