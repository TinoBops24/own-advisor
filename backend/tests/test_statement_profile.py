from datetime import date, timedelta

from app.models.transaction import Category, ClassifiedTransaction, SourceTier
from app.services.dates import parse_statement_dates
from app.services.statement_profile import build_profile

BASE = date(2026, 1, 1)


def txn(
    description: str,
    amount: float,
    category: Category = Category.essential_living,
    txn_date: str | None = None,
    is_credit: bool = False,
) -> ClassifiedTransaction:
    return ClassifiedTransaction(
        description=description,
        amount=amount,
        date=txn_date,
        is_credit=is_credit,
        category=category,
        confidence=1.0,
        source_tier=SourceTier.exact,
    )


def on_day(
    offset: int,
    amount: float,
    category: Category = Category.essential_living,
    is_credit: bool = False,
) -> ClassifiedTransaction:
    # A transaction a fixed number of days after the statement start, so the
    # offset makes the 30-day window clear
    day = (BASE + timedelta(days=offset)).isoformat()
    return txn("MERCHANT", amount, category, day, is_credit)


class TestStatementPeriod:
    def test_period_and_days_covered_come_from_the_rows_when_no_header(self):
        profile = build_profile([on_day(0, 1_000), on_day(20, 1_000)])
        assert profile.period_start == BASE
        assert profile.period_end == BASE + timedelta(days=20)
        assert profile.days_covered == 21
        assert profile.truncated is False
        # The rows carried real years, so the period can be shown with one
        assert profile.year_known is True

    def test_a_header_the_rows_back_up_drives_coverage(self):
        # A backed-up header sets coverage
        start, end = BASE, BASE + timedelta(days=29)
        profile = build_profile([on_day(0, 1_000), on_day(25, 1_000)], start, end)
        assert profile.period_start == start
        assert profile.period_end == end
        # Uses the stated 30 days, not the row span
        assert profile.days_covered == 30
        assert profile.truncated is False

    def test_an_ordinary_month_of_spending_is_usable(self):
        # Rows inside a stated month count as one usable month
        start, end = BASE, BASE + timedelta(days=30)
        rows = [on_day(2, 4_000), on_day(14, 3_000), on_day(29, 2_000)]
        profile = build_profile(rows, start, end)
        assert profile.days_covered == 31
        assert profile.complete_months == 1
        assert profile.reliable is True
        # All rows land in one window
        assert profile.typical_total_outflow == 9_000

    def test_the_same_rows_without_a_header_stay_unusable(self):
        # Without a header, only the row span is known
        rows = [on_day(2, 4_000), on_day(14, 3_000), on_day(29, 2_000)]
        profile = build_profile(rows)
        assert profile.days_covered == 28
        assert profile.complete_months == 0
        assert profile.reliable is False

    def test_header_longer_than_extracted_rows_flags_truncation(self):
        # Header says three months; the page cap gave us only the first three weeks
        start, end = BASE, BASE + timedelta(days=89)
        rows = [on_day(0, 1_000), on_day(20, 1_000)]
        profile = build_profile(rows, start, end)
        # Do not trust a header when rows are missing
        assert profile.days_covered == 21
        assert profile.truncated is True
        # A truncated statement cannot adjust affordability
        assert profile.reliable is False

    def test_header_period_that_does_not_contain_the_rows_is_discarded(self):
        # Seen in a real Capitec statement: the regex matched a date range that
        # ends before the transactions even begin, so it is not the statement
        # period and does not claim coverage or raise a truncation flag
        bogus_start = BASE - timedelta(days=60)
        bogus_end = BASE - timedelta(days=2)
        profile = build_profile([on_day(0, 1_000), on_day(18, 1_000)], bogus_start, bogus_end)
        assert profile.period_start == BASE  # fell back to the rows
        assert profile.period_end == BASE + timedelta(days=18)
        assert profile.truncated is False

    def test_yearless_rows_without_a_header_are_not_shown_with_a_year(self):
        rows = [txn("MERCHANT", 1_000, txn_date="04 Nov"), txn("MERCHANT", 1_000, txn_date="25 Nov")]
        profile = build_profile(rows)
        assert profile.year_known is False

    def test_yearless_rows_take_the_year_from_the_header(self):
        # The upload path passes the header year into the date parser
        parsed = parse_statement_dates(["04 Nov", "25 Nov"], default_year=2025)
        assert parsed == [date(2025, 11, 4), date(2025, 11, 25)]


class TestDateParsing:
    def test_supported_formats(self):
        parsed = parse_statement_dates(
            ["2026-03-01", "2026/03/02", "03/03/2026", "04-03-26", "5 Mar 2026", "06 MARCH 2026"]
        )
        assert parsed == [
            date(2026, 3, 1),
            date(2026, 3, 2),
            date(2026, 3, 3),
            date(2026, 3, 4),
            date(2026, 3, 5),
            date(2026, 3, 6),
        ]

    def test_unparseable_dates_become_none(self):
        assert parse_statement_dates([None, "", "BROUGHT FORWARD", "31/02/2026"]) == [
            None,
            None,
            None,
            None,
        ]

    def test_yearless_dates_roll_over_at_december(self):
        parsed = parse_statement_dates(["15 Nov", "01 Dec", "05 Jan", "20 Jan"])
        years = [d.year for d in parsed]
        months = [d.month for d in parsed]
        assert months == [11, 12, 1, 1]
        assert years[0] == years[1]
        assert years[2] == years[0] + 1 == years[3]

    def test_yearless_dates_inherit_explicit_year(self):
        parsed = parse_statement_dates(["28 Dec 2025", "03 Jan", "10 Jan"])
        assert parsed == [date(2025, 12, 28), date(2026, 1, 3), date(2026, 1, 10)]


class TestCompleteWindows:
    def test_continuous_month_across_a_calendar_boundary_is_one_window(self):
        # 6 Jun to 5 Jul: ~30 continuous days spanning a month boundary; the
        # old calendar-bucket rule counted this as zero complete months
        rows = [
            txn("A", 1_000, Category.essential_living, "2026-06-06"),
            txn("B", 500, Category.transport, "2026-06-20"),
            txn("C", 300, Category.non_essential, "2026-07-05"),
        ]
        profile = build_profile(rows)
        assert profile.complete_months == 1
        assert profile.typical_living_spend == 1_800

    def test_short_statement_has_no_complete_window(self):
        rows = [on_day(0, 1_000), on_day(14, 500, Category.transport)]
        profile = build_profile(rows)
        assert profile.complete_months == 0
        assert profile.typical_living_spend is None
        assert profile.reliable is False

    def test_median_across_windows_resists_an_outlier(self):
        rows = [
            on_day(0, 5_000),   # window 0
            on_day(35, 6_000),  # window 1
            on_day(65, 30_000),  # window 2, an unusually expensive stretch
            on_day(89, 100, Category.transport),  # extends coverage to 3 full windows
        ]
        profile = build_profile(rows)
        assert profile.complete_months == 3
        # median([5000, 6000, 30100]); the mean would be 13700
        assert profile.typical_living_spend == 6_000

    def test_one_complete_window_is_enough_to_adjust(self):
        # A single month is the statement people usually download, so one
        # complete window is the gate; below that it stays advisory
        profile = build_profile([on_day(0, 5_000), on_day(29, 3_000)])
        assert profile.complete_months == 1
        assert profile.reliable is True
        assert profile.typical_total_outflow == 8_000


class TestProfileFigures:
    def test_category_groups_are_reported_separately(self):
        rows = [
            on_day(0, 8_000, Category.essential_living),
            on_day(2, 9_000, Category.housing_cost),
            on_day(4, 4_000, Category.debt_servicing),
            on_day(6, 2_000, Category.savings_transfer),
            on_day(35, 8_000, Category.essential_living),
            on_day(37, 9_000, Category.housing_cost),
            on_day(39, 4_000, Category.debt_servicing),
            on_day(59, 100, Category.transport),  # extends coverage to 2 full windows
        ]
        profile = build_profile(rows)
        assert profile.complete_months == 2
        assert profile.typical_housing_spend == 9_000
        assert profile.typical_debt_spend == 4_000
        # Savings only in window 0, so the other window counts as zero
        assert profile.typical_savings_transfers == 1_000

    def test_empty_and_zero_statements_have_no_profile(self):
        assert build_profile([]) is None
        assert build_profile([txn("ZERO ROW", 0.0)]) is None

    def test_credits_are_excluded_from_spend(self):
        rows = [
            on_day(0, 5_000),
            on_day(35, 6_000),
            on_day(59, 100, Category.transport),
            on_day(10, 99_999, Category.essential_living, is_credit=True),  # money in
        ]
        profile = build_profile(rows)
        # The credit counts as neither living spend nor classified debit spend
        assert profile.typical_living_spend == 5_550
        assert profile.classified_share == 1.0


class TestQualityGate:
    def test_two_clean_windows_are_reliable(self):
        rows = [on_day(0, 5_000), on_day(35, 6_000), on_day(59, 100, Category.transport)]
        profile = build_profile(rows)
        assert profile.complete_months == 2
        assert profile.dated_share == 1.0
        assert profile.classified_share == 1.0
        assert profile.reliable is True

    def test_unclassified_spend_still_counts_as_money_out(self):
        # Cash withdrawals and person-to-person transfers cannot be attributed
        # to a category, but they still left the account; classification is
        # not a gate: the reconciliation compares total money out
        # against what was declared, which needs no categories at all
        rows = [
            on_day(0, 5_000),
            on_day(35, 6_000),
            on_day(59, 100, Category.transport),
            on_day(10, 20_000, Category.uncategorised),
        ]
        profile = build_profile(rows)
        assert profile.classified_share < 0.8
        assert profile.reliable is True
        assert profile.typical_unclassified_spend == 10_000
        # The unattributable R20k is inside total money out, not lost
        assert profile.typical_total_outflow == 15_550

    def test_savings_transfers_are_left_out_of_money_out(self):
        # That money is still the user's and could go to a bond instead, so
        # counting it as spending would penalise saving
        rows = [
            on_day(0, 5_000),
            on_day(35, 5_000),
            on_day(59, 100, Category.transport),
            on_day(10, 4_000, Category.savings_transfer),
        ]
        profile = build_profile(rows)
        assert profile.typical_savings_transfers == 2_000
        assert profile.typical_total_outflow == 5_050

    def test_mostly_undated_spend_fails_the_gate(self):
        rows = [
            on_day(0, 5_000),
            on_day(35, 6_000),
            on_day(59, 100, Category.transport),
            txn("UNDATED", 20_000, Category.essential_living, None),
        ]
        profile = build_profile(rows)
        assert profile.dated_share < 0.8
        assert profile.reliable is False
        # Undated rows cannot be placed in a window, so they stay out of the medians
        assert profile.typical_living_spend == 5_550
