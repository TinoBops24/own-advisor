# Explain score.

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import get_db
from app.models.scoring import ExplainRequest, ExplanationResponse
from app.services import session_service
from app.services.api_client import LLMClient

router = APIRouter(tags=["explain"])


@router.post("/explain", response_model=ExplanationResponse)
async def explain(payload: ExplainRequest, db: Session = Depends(get_db)):
    row = session_service.get(db, payload.session_id)
    if row is None:
        raise HTTPException(status_code=404, detail="session not found")
    if not session_service.has_scoring(db, payload.session_id):
        raise HTTPException(status_code=409, detail="session has not been scored yet")

    scoring = session_service.compute_for_session(db, row)
    text = await LLMClient().explain(scoring)
    if text is None:
        # No text if LLM fails.
        return ExplanationResponse(
            session_id=payload.session_id, generated=False, explanation=""
        )
    return ExplanationResponse(
        session_id=payload.session_id,
        generated=True,
        explanation=text,
        provider=settings.llm_provider,
    )
