# Document Intelligence extraction.
# Reads PDF tables only.

import logging

from app.config import settings
from app.models.transaction import ExtractedTransaction

logger = logging.getLogger(__name__)

DATE_HEADERS = ("date",)
DESCRIPTION_HEADERS = ("description", "details", "narration", "reference", "transaction")
AMOUNT_HEADERS = ("amount", "debit", "value", "charge")


class ExtractionError(RuntimeError):
    pass


class NotConfiguredError(ExtractionError):
    pass


def _parse_amount(raw: str) -> float | None:
    # Parse common rand amounts.
    text = (raw or "").replace("R", "").replace(",", "").replace(" ", "").strip()
    if not text:
        return None
    negative = text.endswith("-") or text.startswith("-") or (
        text.startswith("(") and text.endswith(")")
    )
    text = text.strip("()-")
    try:
        value = float(text)
    except ValueError:
        return None
    return -value if negative else value


def _header_index(headers: list[str], candidates: tuple[str, ...]) -> int | None:
    for idx, header in enumerate(headers):
        if any(word in header for word in candidates):
            return idx
    return None


def transactions_from_tables(tables) -> list[ExtractedTransaction]:
    # Find date, description, amount columns.
    # Skip unclear tables.
    out: list[ExtractedTransaction] = []
    for table in tables:
        grid: dict[tuple[int, int], str] = {}
        for cell in table.cells:
            grid[(cell.row_index, cell.column_index)] = (cell.content or "").strip()

        headers = [grid.get((0, col), "").lower() for col in range(table.column_count)]
        desc_col = _header_index(headers, DESCRIPTION_HEADERS)
        amount_col = _header_index(headers, AMOUNT_HEADERS)
        date_col = _header_index(headers, DATE_HEADERS)
        if desc_col is None or amount_col is None:
            continue

        for row in range(1, table.row_count):
            description = grid.get((row, desc_col), "")
            amount = _parse_amount(grid.get((row, amount_col), ""))
            if not description or amount is None:
                continue
            date = grid.get((row, date_col), "") if date_col is not None else ""
            out.append(
                ExtractedTransaction(description=description, amount=amount, date=date or None)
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


async def extract_transactions(pdf_bytes: bytes, blob_name: str) -> list[ExtractedTransaction]:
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
    return rows
