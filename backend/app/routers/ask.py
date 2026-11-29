# Results chat

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.config import settings
from app.deps import get_db
from app.models.scoring import AskRequest, AskResponse
from app.services import session_service
from app.services.ask_service import answer_question

router = APIRouter(tags=["ask"])


@router.post("/ask", response_model=AskResponse)
async def ask(payload: AskRequest, db: Session = Depends(get_db)):
    row = session_service.get(db, payload.session_id)
    if row is None:
        raise HTTPException(status_code=404, detail="session not found")
    if not session_service.has_scoring(db, payload.session_id):
        raise HTTPException(status_code=409, detail="session has not been scored yet")

    questionnaire = session_service.questionnaire_from_row(db, row)
    scoring = session_service.compute_for_session(db, row)
    transactions = session_service.list_transactions(db, payload.session_id)
    profile = session_service.profile_for_session(db, row, transactions)

    answer, generated = await answer_question(
        payload.question, payload.history, scoring, questionnaire, profile
    )
    return AskResponse(
        session_id=payload.session_id,
        generated=generated,
        answer=answer,
        provider=settings.llm_provider if generated else None,
    )
