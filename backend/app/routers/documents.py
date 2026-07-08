# Upload PDF and extract rows.

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models.transaction import (
    Category,
    ClassifiedTransaction,
    SourceTier,
    UploadResponse,
)
from app.services import session_service
from app.services.doc_intelligence import (
    ExtractionError,
    NotConfiguredError,
    extract_transactions,
)

router = APIRouter(prefix="/documents", tags=["documents"])


@router.post("/upload", response_model=UploadResponse)
async def upload_statement(
    session_id: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    if session_service.get(db, session_id) is None:
        raise HTTPException(status_code=404, detail="session not found")
    if file.content_type not in ("application/pdf", "application/octet-stream"):
        raise HTTPException(status_code=400, detail="only PDF statements are accepted")

    pdf_bytes = await file.read()
    try:
        extracted = await extract_transactions(pdf_bytes, blob_name=f"{session_id}.pdf")
    except NotConfiguredError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except ExtractionError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    # Save before classification.
    placeholders = [
        ClassifiedTransaction(
            **txn.model_dump(),
            category=Category.uncategorised,
            confidence=0.0,
            source_tier=SourceTier.unmatched,
        )
        for txn in extracted
    ]
    session_service.replace_transactions(db, session_id, placeholders)
    return UploadResponse(session_id=session_id, transactions=extracted)
