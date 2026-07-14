# Explain score

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import get_db
from app.models.scoring import ExplainRequest, ExplanationResponse
from app.services import session_service
from app.services.api_client import LLMClient, build_fallback_explanation

logger = logging.getLogger(__name__)

router = APIRouter(tags=["explain"])


@router.post("/explain", response_model=ExplanationResponse)
async def explain(payload: ExplainRequest, db: Session = Depends(get_db)):
    row = session_service.get(db, payload.session_id)
    if row is None:
        raise HTTPException(status_code=404, detail="session not found")
    if not session_service.has_scoring(db, payload.session_id):
        raise HTTPException(status_code=409, detail="session has not been scored yet")

    questionnaire = session_service.questionnaire_from_row(db, row)
    scoring = session_service.compute_for_session(db, row)
    transactions = session_service.list_transactions(db, payload.session_id)
    profile = session_service.profile_for_session(db, row, transactions)

    content = await LLMClient().explain(scoring, questionnaire, profile)
    if content is None:
        # Log fallback use
        logger.warning("explanation fell back for session %s", payload.session_id)
        return ExplanationResponse(
            session_id=payload.session_id,
            generated=False,
            explanation=build_fallback_explanation(scoring, questionnaire),
        )
    return ExplanationResponse(
        session_id=payload.session_id,
        generated=True,
        explanation=content,
        provider=settings.llm_provider,
    )
