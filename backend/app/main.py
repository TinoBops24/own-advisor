# FastAPI app.

import asyncio
import contextlib
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text

from app.config import SESSION_TTL_HOURS, settings
from app.db.session import SessionLocal
from app.routers import classify, documents, explain, questionnaire, score

logger = logging.getLogger(__name__)

PURGE_INTERVAL_SECONDS = 3600


async def _purge_loop() -> None:
    # Delete old sessions hourly.
    # Child rows cascade.
    while True:
        if SessionLocal is not None:
            try:
                db = SessionLocal()
                try:
                    db.execute(
                        text(
                            "DELETE FROM sessions "
                            "WHERE created_at < DATEADD(HOUR, -:hours, SYSUTCDATETIME())"
                        ),
                        {"hours": SESSION_TTL_HOURS},
                    )
                    db.commit()
                finally:
                    db.close()
            except Exception:
                logger.exception("session purge failed")
        await asyncio.sleep(PURGE_INTERVAL_SECONDS)


@asynccontextmanager
async def lifespan(app: FastAPI):
    task = asyncio.create_task(_purge_loop())
    yield
    task.cancel()
    with contextlib.suppress(asyncio.CancelledError):
        await task


app = FastAPI(title="Buy or Rent Advisor", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(questionnaire.router)
app.include_router(documents.router)
app.include_router(classify.router)
app.include_router(score.router)
app.include_router(explain.router)
