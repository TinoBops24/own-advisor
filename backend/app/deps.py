# FastAPI dependencies.

from fastapi import HTTPException

from app.db.session import SessionLocal


def get_db():
    # Close session after request.
    if SessionLocal is None:
        raise HTTPException(status_code=503, detail="DATABASE_URL is not configured")
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
