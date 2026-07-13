# Document Intelligence extraction.
# Reads PDF tables only.

import logging
import re
from datetime import date
from typing import NamedTuple

from app.config import settings
from app.models.transaction import ExtractedTransaction
from app.services.dates import parse_date

logger = logging.getLogger(__name__)


class ColumnLayout(NamedTuple):
    # Column positions reused across continuation pages of the same statement.
    desc_col: int
    debit_col: int
    credit_col: int | None
    date_col: int | None
    column_count: int


class StatementExtract(NamedTuple):
    # Transaction rows plus the period the statement says it covers.
    transactions: list[ExtractedTransaction]
    period_start: date | None
    period_end: date | None


# The period is stated in the header, e.g. "Statement period: 24 March 2023 to
# 15 April 2023". Reading it gives real years (rows often omit them) and
# exposes truncation when the rows we extracted cover less than it claims.
PERIOD_SEARCH_CHARS = 3000
PERIOD_KEYWORDS = ("period", "statement", "from", "date")

_DATE_TOKEN = (
    r"\d{1,2}[\s/.-]+[A-Za-z]{3,9}\.?[\s/.-]+\d{2,4}"  # 24 March 2023
    r"|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}"                   # 2023-03-24
    r"|\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}"                 # 24/03/2023
)
# Banks separate the two dates with "to", a dash, or a second label such as
# "Date To:", so all three forms are accepted.
_SEPARATOR = r"\s*(?:date\s*to\s*:?|to|until|[-–—])\s*"
_PERIOD_RE = re.compile(rf"({_DATE_TOKEN}){_SEPARATOR}({_DATE_TOKEN})", re.IGNORECASE)


def statement_period(content: str) -> tuple[date, date] | None:
    # Only trust a date range that sits near period wording in the header, so
    # a transaction row that happens to hold two dates cannot be mistaken for
    # the statement period.
    head = content[:PERIOD_SEARCH_CHARS]
    for match in _PERIOD_RE.finditer(head):
        context = head[max(0, match.start() - 60) : match.start()].lower()
        if not any(word in context for word in PERIOD_KEYWORDS):
            continue
        start, end = parse_date(match.group(1)), parse_date(match.group(2))
        if start is not None and end is not None and start <= end:
            return start, end
    return None

DATE_HEADERS = ("date",)
DESCRIPTION_HEADERS = ("description", "details", "narration", "reference", "transaction")
# A statement uses either one signed amount column or separate debit and
# credit columns. Both layouts are recognised so money in (credits) can be
# told apart from money out (debits).
DEBIT_HEADERS = ("debit", "amount", "value", "charge", "money out")
CREDIT_HEADERS = ("credit", "deposit", "money in")

# Balance and summary lines are not spending, so they are dropped rather
# than classified. Zero-value rows (narrative fee notices, sub-totals) are
# dropped by amount.
NON_TRANSACTION_MARKERS = (
    "opening balance",
    "closing balance",
    "balance brought forward",
    "balance carried forward",
)


def _is_non_transaction(description: str) -> bool:
    lowered = description.lower()
    return any(marker in lowered for marker in NON_TRANSACTION_MARKERS)


class ExtractionError(RuntimeError):
    pass


class NotConfiguredError(ExtractionError):
    pass


def _parse_amount(raw: str) -> tuple[float, bool] | None:
    # Returns (magnitude, is_credit). Only an explicit "Cr" suffix marks a
    # credit (money in) so the caller can keep it out of a spending breakdown.
    text = (raw or "").replace("R", "").replace(",", "").replace(" ", "").strip()
    if not text:
        return None
    upper = text.upper()
    is_credit = upper.endswith("CR")
    if is_credit or upper.endswith("DR"):
        text = text[:-2]
    text = text.strip("()-")
    try:
        value = float(text)
    except ValueError:
        return None
    return value, is_credit


def _header_index(headers: list[str], candidates: tuple[str, ...]) -> int | None:
    for idx, header in enumerate(headers):
        if any(word in header for word in candidates):
            return idx
    return None


def _clean_header(text: str) -> bool:
    # A real column header is short; a garbled continuation header is a paragraph.
    return 0 < len(text) <= 40


def transactions_from_tables(tables) -> list[ExtractedTransaction]:
    # Statements span pages. Continuation pages often repeat no header, or a
    # garbled one, so the column layout from the first clean transaction table
    # is reused for same-width tables that follow.
    out: list[ExtractedTransaction] = []
    template: ColumnLayout | None = None

    for table in tables:
        grid: dict[tuple[int, int], str] = {}
        for cell in table.cells:
            grid[(cell.row_index, cell.column_index)] = (cell.content or "").strip()

        headers = [grid.get((0, col), "").lower() for col in range(table.column_count)]
        desc_col = _header_index(headers, DESCRIPTION_HEADERS)
        debit_col = _header_index(headers, DEBIT_HEADERS)
        credit_col = _header_index(headers, CREDIT_HEADERS)
        date_col = _header_index(headers, DATE_HEADERS)

        reliable = (
            desc_col is not None
            and debit_col is not None
            and _clean_header(headers[desc_col])
        )
        if reliable:
            template = ColumnLayout(desc_col, debit_col, credit_col, date_col, table.column_count)
            start_row = 1
        elif template is not None and table.column_count == template.column_count:
            desc_col, debit_col, credit_col, date_col, _ = template
            start_row = 0
        else:
            continue

        for row in range(start_row, table.row_count):
            description = grid.get((row, desc_col), "")
            if not description or _is_non_transaction(description):
                continue
            date = grid.get((row, date_col), "") if date_col is not None else ""

            # A populated cell in a separate credit column is money in;
            # otherwise the debit/amount column applies, where a "Cr" suffix
            # marks money in for single-column statements.
            credit = (
                _parse_amount(grid.get((row, credit_col), "")) if credit_col is not None else None
            )
            if credit is not None and credit[0] != 0:
                amount, is_credit = credit[0], True
            else:
                parsed = _parse_amount(grid.get((row, debit_col), ""))
                if parsed is None or parsed[0] == 0:
                    continue
                amount, is_credit = parsed

            out.append(
                ExtractedTransaction(
                    description=description, amount=amount, date=date or None, is_credit=is_credit
                )
            )
    return out


async def _analyze(pdf_bytes: bytes):
    from azure.ai.documentintelligence.aio import DocumentIntelligenceClient
    from azure.core.credentials import AzureKeyCredential

    # Key locally, identity in Azure.
    if settings.doc_intelligence_key:
        credential = AzureKeyCredential(settings.doc_intelligence_key)
    else:
        from azure.identity.aio import DefaultAzureCredential

        credential = DefaultAzureCredential()

    async with DocumentIntelligenceClient(settings.doc_intelligence_endpoint, credential) as client:
        poller = await client.begin_analyze_document(
            "prebuilt-layout", pdf_bytes, content_type="application/pdf"
        )
        return await poller.result()


async def _upload_blob(data: bytes, name: str) -> bool:
    if not settings.blob_connection_string:
        logger.info("blob storage not configured, skipping transient upload")
        return False
    from azure.storage.blob.aio import BlobServiceClient

    async with BlobServiceClient.from_connection_string(settings.blob_connection_string) as service:
        container = service.get_container_client(settings.blob_container_name)
        await container.upload_blob(name, data, overwrite=True)
    return True


async def _delete_blob(name: str) -> None:
    from azure.storage.blob.aio import BlobServiceClient

    try:
        async with BlobServiceClient.from_connection_string(
            settings.blob_connection_string
        ) as service:
            container = service.get_container_client(settings.blob_container_name)
            await container.delete_blob(name)
    except Exception:
        logger.exception("failed to delete transient blob %s", name)


async def extract_transactions(pdf_bytes: bytes, blob_name: str) -> StatementExtract:
    if not settings.doc_intelligence_endpoint:
        raise NotConfiguredError("document intelligence is not configured")

    from azure.core.exceptions import AzureError

    uploaded = await _upload_blob(pdf_bytes, blob_name)
    try:
        result = await _analyze(pdf_bytes)
    except AzureError as exc:
        raise ExtractionError(f"document analysis failed: {exc}") from exc
    finally:
        if uploaded:
            await _delete_blob(blob_name)

    rows = transactions_from_tables(result.tables or [])
    if not rows:
        raise ExtractionError("no transaction table found in the document")

    period = statement_period(result.content or "")
    # Pages analysed is the plain check on whether the whole document was read:
    # the free tier silently caps a document at its first two pages.
    logger.info(
        "extracted %d rows from %d page(s), %d table(s); statement period %s",
        len(rows),
        len(result.pages or []),
        len(result.tables or []),
        f"{period[0]} to {period[1]}" if period else "not found in header",
    )
    return StatementExtract(
        transactions=rows,
        period_start=period[0] if period else None,
        period_end=period[1] if period else None,
    )
