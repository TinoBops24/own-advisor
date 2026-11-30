# Questionnaire models

from datetime import datetime
from enum import Enum

from pydantic import BaseModel, Field, model_validator


class LivingArrangement(str, Enum):
    renting = "renting"
    paying_mortgage = "paying_mortgage"
    own_outright = "own_outright"


class EmploymentType(str, Enum):
    permanent = "permanent"
    contract = "contract"
    self_employed = "self_employed"


class RateRiseResponse(str, Enum):
    # "If your repayment rose by R1 000 next year, what would you do?"
    cover = "cover"
    cut_back = "cut_back"
    struggle = "struggle"


class PropertyType(str, Enum):
    sectional_title = "sectional_title"
    freehold = "freehold"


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
    # Rand per month unless stated

    net_monthly_income: float = Field(..., gt=0, description="Net monthly income after deductions")
    living_arrangement: LivingArrangement
    # Used for comparison, not deducted twice
    current_housing_cost: float = Field(
        0.0, ge=0, description="Current monthly rent or bond, including levies, rates and utilities"
    )
    liquid_savings: float = Field(
        ..., ge=0, description="Savings available for buying, leaving out an emergency fund"
    )
    purchase_price: float = Field(..., gt=0, description="Total purchase price of the target house")
    monthly_living_expenses: float = Field(
        ..., ge=0, description="Monthly living expenses excluding housing and debt"
    )
    debts: list[DebtEntry] = Field(default_factory=list, max_length=20)
    location: str | None = Field(None, max_length=120, description="Town or city of the target house")
    employment_type: EmploymentType
    time_horizon_years: float = Field(..., ge=0, le=50, description="Years the user plans to stay in the home")
    # Name kept from the first schema; it now holds the rent of a home like the one being bought
    max_rent_utilities: float | None = Field(
        None, gt=0, description="Monthly rent for a similar home in the same area; estimated from the price when blank"
    )
    rate_rise_response: RateRiseResponse
    # Optional in the API so older sessions still load; the questionnaire asks for them, and the
    # engine marks the checks that need them as not checked when they are missing
    gross_monthly_income: float | None = Field(
        None, gt=0, description="Gross monthly household income of everyone on the bond"
    )
    first_time_buyer: bool | None = None
    property_type: PropertyType | None = None
    monthly_levy: float = Field(0.0, ge=0, description="Body corporate or HOA levy for the target home")
    monthly_rates: float | None = Field(
        None, ge=0, description="Municipal rates for the target home; estimated from the price when blank"
    )


class QuestionnaireOut(BaseModel):
    # New session response

    session_id: str
    created_at: datetime
