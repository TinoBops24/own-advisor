# Questionnaire models.

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field, model_validator


class LivingArrangement(str, Enum):
    renting = "renting"
    paying_mortgage = "paying_mortgage"
    own_outright = "own_outright"


class DebtType(str, Enum):
    vehicle_finance = "vehicle_finance"
    personal_loan = "personal_loan"
    credit_card = "credit_card"
    retail_account = "retail_account"
    student_loan = "student_loan"
    existing_home_loan = "existing_home_loan"
    other = "other"


class DebtEntry(BaseModel):
    debt_type: DebtType
    monthly_repayment: float = Field(..., gt=0)
    remaining_months: int | None = Field(None, ge=1, le=600)
    ongoing: bool = False

    @model_validator(mode="after")
    def validate_term(self):
        if self.ongoing and self.remaining_months is not None:
            raise ValueError("ongoing debt cannot have remaining months")
        if not self.ongoing and self.remaining_months is None:
            raise ValueError("fixed-term debt requires remaining months")
        return self


class QuestionnaireCreate(BaseModel):
    # Rand per month unless stated.

    net_monthly_income: float = Field(..., gt=0, description="Net monthly income after deductions")
    living_arrangement: LivingArrangement
    # What housing costs the user today. Buying replaces it with the bond and
    # renting replaces it with the target rent, so it never enters the
    # cash-flow maths: it grounds the comparison shown to the user and lets a
    # statement's outflow be reconciled without counting rent twice.
    current_housing_cost: float = Field(
        0.0, ge=0, description="Current monthly rent or bond, including levies, rates and utilities"
    )
    liquid_savings: float = Field(..., ge=0, description="Total liquid savings available as a deposit")
    purchase_price: float = Field(..., gt=0, description="Total purchase price of the target house")
    monthly_living_expenses: float = Field(
        ..., ge=0, description="Monthly living expenses excluding housing and debt"
    )
    debts: list[DebtEntry] = Field(default_factory=list, max_length=20)
    location: str | None = Field(None, max_length=120, description="Town or city of the target house")
    job_city_stability: bool = Field(..., description="Whether the user expects job and city stability")
    time_horizon_years: float = Field(..., ge=0, le=50, description="Years the user plans to stay in the home")
    max_rent_utilities: float = Field(..., gt=0, description="Combined monthly rent plus utilities user would pay")
    risk_appetite: int = Field(..., ge=1, le=5, description="Financial risk comfort: 1 averse, 5 comfortable")


class QuestionnaireOut(BaseModel):
    # New session response.

    session_id: str
    created_at: datetime
