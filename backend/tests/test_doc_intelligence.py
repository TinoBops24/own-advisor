from datetime import date
from types import SimpleNamespace

import pytest

from app.services.doc_intelligence import statement_period, transactions_from_tables


def make_table(rows: list[list[str]]) -> SimpleNamespace:
    # Fake Document Intelligence table: row 0 is the header. Mirrors the
    # cells/row_count/column_count shape the extractor reads.
    cells = [
        SimpleNamespace(row_index=r, column_index=c, content=content)
        for r, row in enumerate(rows)
        for c, content in enumerate(row)
    ]
    return SimpleNamespace(
        cells=cells, row_count=len(rows), column_count=max(len(row) for row in rows)
    )


def test_two_column_layout_separates_debits_and_credits():
    table = make_table(
        [
            ["Date", "Description", "Debit", "Credit"],
            ["2026-06-06", "WOOLWORTHS", "150.00", ""],
            ["2026-06-07", "SALARY ACME LTD", "", "32000.00"],
        ]
    )
    txns = transactions_from_tables([table])
    by_desc = {t.description: t for t in txns}
    assert by_desc["WOOLWORTHS"].is_credit is False
    assert by_desc["WOOLWORTHS"].amount == 150.0
    assert by_desc["SALARY ACME LTD"].is_credit is True
    assert by_desc["SALARY ACME LTD"].amount == 32_000.0


def test_single_column_uses_cr_suffix_for_direction():
    table = make_table(
        [
            ["Date", "Description", "Amount"],
            ["2026-06-06", "WOOLWORTHS", "150.00 Dr"],
            ["2026-06-07", "AMAZON REFUND", "59.00 Cr"],
        ]
    )
    txns = transactions_from_tables([table])
    assert {t.description: t.is_credit for t in txns} == {
        "WOOLWORTHS": False,
        "AMAZON REFUND": True,
    }


def test_balance_and_zero_rows_are_dropped():
    table = make_table(
        [
            ["Date", "Description", "Amount"],
            ["2026-06-01", "Opening balance", "521.30"],
            ["2026-06-11", "Monthly fee notice", "0.00"],
            ["2026-06-06", "WOOLWORTHS", "150.00"],
        ]
    )
    txns = transactions_from_tables([table])
    assert [t.description for t in txns] == ["WOOLWORTHS"]


@pytest.mark.parametrize(
    ("header", "expected"),
    [
        (
            "Statement Period: 24 March 2023 to 15 April 2023",
            (date(2023, 3, 24), date(2023, 4, 15)),
        ),
        ("Statement period 01/03/2023 - 31/03/2023", (date(2023, 3, 1), date(2023, 3, 31))),
        ("Statement from 2023-03-24 to 2023-04-15", (date(2023, 3, 24), date(2023, 4, 15))),
        ("Date From: 04 Nov 2025 Date To: 25 Nov 2025", (date(2025, 11, 4), date(2025, 11, 25))),
    ],
)
def test_statement_period_read_from_header(header, expected):
    assert statement_period(f"FIRST NATIONAL BANK\n{header}\nAccount 123") == expected


def test_statement_period_ignores_date_ranges_without_period_wording():
    # A stray pair of dates in the body must not be mistaken for the period.
    assert statement_period("Cardholder travelled 03/03/2023 - 09/03/2023 abroad") is None


def test_statement_period_absent_returns_none():
    assert statement_period("FIRST NATIONAL BANK\nAccount 123") is None
    assert statement_period("") is None


def test_continuation_page_reuses_prior_layout():
    # A second table with no usable header reuses the first table's columns.
    first = make_table(
        [
            ["Date", "Description", "Debit", "Credit"],
            ["2026-06-06", "WOOLWORTHS", "150.00", ""],
        ]
    )
    continuation = make_table([["2026-06-07", "SALARY ACME LTD", "", "32000.00"]])
    txns = transactions_from_tables([first, continuation])
    assert len(txns) == 2
    assert txns[1].description == "SALARY ACME LTD"
    assert txns[1].is_credit is True
