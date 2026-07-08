# Create session.

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models.questionnaire import QuestionnaireCreate, QuestionnaireOut
from app.services import session_service

router = APIRouter(prefix="/questionnaire", tags=["questionnaire"])


@router.post("", response_model=QuestionnaireOut)
async def create_session(payload: QuestionnaireCreate, db: Session = Depends(get_db)):
    row = session_service.create(db, payload)
    return QuestionnaireOut(session_id=str(row.id), created_at=row.created_at)
