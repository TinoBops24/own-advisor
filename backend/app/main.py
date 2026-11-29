# FastAPI app

import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import OperationalError

from app import config
from app.config import settings
from app.routers import ask, classify, documents, explain, questionnaire, score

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


def _open(bound: float) -> float | None:
    # JSON has no infinity; None marks an open-ended top band
    return None if bound == float("inf") else bound


@app.get("/rates")
async def rates() -> dict:
    # Public figures the website shows, straight from the settings the engine uses
    return {
        "prime_rate": settings.prime_rate,
        "prime_checked": settings.prime_checked,
        "bond_term_years": settings.bond_term_years,
        "transfer_duty": [[_open(u), base, rate] for u, base, rate in config.TRANSFER_DUTY_BRACKETS],
        "conveyancing_fees": [
            [_open(u), base, lower, step, per_step]
            for u, base, lower, step, per_step in config.CONVEYANCING_FEE_BANDS
        ],
        "deeds_transfer_fees": [[_open(u), fee] for u, fee in config.DEEDS_TRANSFER_FEES],
        "deeds_bond_fees": [[_open(u), fee] for u, fee in config.DEEDS_BOND_FEES],
        "deeds_lodgement_fee": config.DEEDS_LODGEMENT_FEE,
        "fica_fee_per_person": config.FICA_FEE_PER_PERSON,
        "attorney_sundries": config.ATTORNEY_SUNDRIES,
        "vat_rate": config.VAT_RATE,
        "bank_initiation_fee": config.BANK_INITIATION_FEE,
        "bank_service_fee": config.BANK_SERVICE_FEE,
        "maintenance_share": config.MAINTENANCE_SHARE,
        "rates_fallback_share": config.RATES_FALLBACK_SHARE,
        "bank_repayment_limit": config.BANK_REPAYMENT_LIMIT,
        "rate_stress_points": config.RATE_STRESS_POINTS,
        "first_home_finance_income_limit": config.FIRST_HOME_FINANCE_INCOME_LIMIT,
        "projection": {
            "years": config.PROJECTION_YEARS,
            "house_price_growth": config.HOUSE_PRICE_GROWTH,
            "rent_growth": config.RENT_GROWTH,
            "owner_cost_growth": config.OWNER_COST_GROWTH,
            "investment_return": config.INVESTMENT_RETURN,
            "selling_costs_share": config.SELLING_COSTS_SHARE,
        },
    }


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
app.include_router(ask.router)
