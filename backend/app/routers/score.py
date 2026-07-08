# Score and results.

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.deps import get_db
from app.models.scoring import ResultsResponse, ScoreRequest, ScoringResult
from app.services import session_service
from app.services.classifier import totals_by_category

router = APIRouter(tags=["score"])


@router.post("/score", response_model=ScoringResult)
async def score(payload: ScoreRequest, db: Session = Depends(get_db)):
    row = session_service.get(db, payload.session_id)
    if row is None:
        raise HTTPException(status_code=404, detail="session not found")

    result = session_service.compute_for_session(db, row)
    session_service.save_scoring(db, result)
    return result


@router.get("/results/{session_id}", response_model=ResultsResponse)
async def results(session_id: str, db: Session = Depends(get_db)):
    row = session_service.get(db, session_id)
    if row is None:
        raise HTTPException(status_code=404, detail="session not found")

    transactions = session_service.list_transactions(db, session_id)
    scoring = (
        session_service.compute_for_session(db, row)
        if session_service.has_scoring(db, session_id)
        else None
    )
    return ResultsResponse(
        session_id=session_id,
        questionnaire=session_service.questionnaire_from_row(row),
        scoring=scoring,
        transactions=transactions or None,
        totals_by_category=totals_by_category(transactions) if transactions else None,
    )
