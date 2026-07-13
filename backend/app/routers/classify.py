# Classify stored rows.

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models.transaction import ClassifyRequest, ClassifyResponse, ExtractedTransaction
from app.services import session_service
from app.services.api_client import LLMClient
from app.services.classifier import classify_batch, load_rules, totals_by_category

router = APIRouter(tags=["classify"])

RULES = load_rules()


@router.post("/classify", response_model=ClassifyResponse)
async def classify(payload: ClassifyRequest, db: Session = Depends(get_db)):
    if session_service.get(db, payload.session_id) is None:
        raise HTTPException(status_code=404, detail="session not found")

    stored = session_service.list_transactions(db, payload.session_id)
    if not stored:
        raise HTTPException(status_code=400, detail="no transactions uploaded for this session")

    extracted = [
        ExtractedTransaction(
            description=t.description, amount=t.amount, mcc=t.mcc, date=t.date, is_credit=t.is_credit
        )
        for t in stored
    ]
    llm = LLMClient()
    classified = await classify_batch(extracted, RULES, llm if llm.configured else None)
    session_service.replace_transactions(db, payload.session_id, classified)

    return ClassifyResponse(
        session_id=payload.session_id,
        transactions=classified,
        totals_by_category=totals_by_category(classified),
    )
