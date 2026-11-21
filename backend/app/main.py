# FastAPI app

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app.config import settings
from app.routers import classify, documents, explain, questionnaire, score

# App logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s:%(name)s:%(message)s")

logger = logging.getLogger(__name__)

app = FastAPI(
    title="Buy or Rent Advisor",
    version="1.0.0",
    docs_url="/docs" if settings.api_docs_enabled else None,
    redoc_url="/redoc" if settings.api_docs_enabled else None,
    openapi_url="/openapi.json" if settings.api_docs_enabled else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", include_in_schema=False)
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/rates")
async def rates() -> dict[str, float | str]:
    # Public figures the website shows; no database needed
    return {"prime_rate": settings.prime_rate, "prime_checked": settings.prime_checked}


@app.exception_handler(OperationalError)
async def db_unreachable(request: Request, exc: OperationalError) -> JSONResponse:
    # Return one clean message for database connection failures
    logger.warning("database unreachable: %s", exc)
    return JSONResponse(
        status_code=503,
        content={"detail": "The database is temporarily unavailable. Please try again shortly."},
    )

app.include_router(questionnaire.router)
app.include_router(documents.router)
app.include_router(classify.router)
app.include_router(score.router)
app.include_router(explain.router)
