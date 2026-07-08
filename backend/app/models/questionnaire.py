# Questionnaire models.

from datetime import datetime

from pydantic import BaseModel, Field


class QuestionnaireCreate(BaseModel):
    # Rand per month unless stated.

    gross_monthly_income: float = Field(..., gt=0, description="Gross monthly income")
    liquid_savings: float = Field(..., ge=0, description="Total liquid savings available as a deposit")
    purchase_price: float = Field(..., gt=0, description="Total purchase price of the target house")
    monthly_living_expenses: float = Field(..., ge=0, description="Estimated monthly living expenses")
    existing_debt_repayment: float = Field(
        0, ge=0, description="Monthly repayment on existing debt, zero if none"
    )
    location: str | None = Field(None, max_length=120, description="Town or city of the target house")
    job_city_stability: int = Field(
        ..., ge=1, le=5, description="How settled in job and city: 1 likely to move, 5 fully settled"
    )
    time_horizon_years: float = Field(..., ge=0, le=50, description="Years the user plans to stay in the home")
    max_rent_utilities: float = Field(..., gt=0, description="Combined monthly rent plus utilities user would pay")
    maintenance_buffer: bool = Field(..., description="Whether extra savings exist for property upkeep")
    risk_appetite: int = Field(..., ge=1, le=5, description="Financial risk comfort: 1 averse, 5 comfortable")


class QuestionnaireOut(BaseModel):
    # New session response.

    session_id: str
    created_at: datetime
