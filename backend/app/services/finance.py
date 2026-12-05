# Money calculations behind the verdict
# Pure functions: no database, no AI

import math

from app.config import (
    ATTORNEY_SUNDRIES,
    BANK_INITIATION_FEE,
    CONVEYANCING_FEE_BANDS,
    DEEDS_BOND_FEES,
    DEEDS_LODGEMENT_FEE,
    DEEDS_TRANSFER_FEES,
    FICA_FEE_PER_PERSON,
    HOUSE_PRICE_GROWTH,
    INVESTMENT_RETURN,
    OWNER_COST_GROWTH,
    PROJECTION_YEARS,
    RENT_GROWTH,
    SELLING_COSTS_SHARE,
    TRANSFER_DUTY_BRACKETS,
    VAT_RATE,
)
from app.models.scoring import UpfrontCosts


def transfer_duty(price: float) -> float:
    lower = 0.0
    for upper, base, rate in TRANSFER_DUTY_BRACKETS:
        if price <= upper:
            return base + (price - lower) * rate
        lower = upper
    return 0.0  # unreachable: the last bracket is open-ended


def conveyancing_fee(value: float) -> float:
    # LSSA guideline fee excluding VAT; each started step is charged in full
    for upper, base, lower, step, per_step in CONVEYANCING_FEE_BANDS:
        if value <= upper:
            return base + math.ceil((value - lower) / step) * per_step if value > lower else base
    return 0.0  # unreachable: the last band is open-ended


def deeds_office_fee(value: float, table: list[tuple[float, float]]) -> float:
    return next(fee for upper, fee in table if value <= upper)


def upfront_costs(price: float, savings: float) -> UpfrontCosts:
    # Once-off costs come out of savings before anything is left for the deposit
    per_instruction = (FICA_FEE_PER_PERSON + ATTORNEY_SUNDRIES) * (1 + VAT_RATE)
    duty = transfer_duty(price)
    transfer_attorney = conveyancing_fee(price) * (1 + VAT_RATE)
    transfer_deeds = deeds_office_fee(price, DEEDS_TRANSFER_FEES) + DEEDS_LODGEMENT_FEE
    transfer_side = duty + transfer_attorney + per_instruction + transfer_deeds
    # Bond costs depend on the bond, which depends on what the transfer costs leave
    bond = max(price - max(savings - transfer_side, 0.0), 0.0)
    if bond:
        bond_attorney = conveyancing_fee(bond) * (1 + VAT_RATE)
        bond_deeds = deeds_office_fee(bond, DEEDS_BOND_FEES) + DEEDS_LODGEMENT_FEE
        bond_disbursements, initiation = per_instruction, BANK_INITIATION_FEE
    else:
        bond_attorney = bond_deeds = bond_disbursements = initiation = 0.0
    return UpfrontCosts(
        transfer_duty=round(duty, 2),
        transfer_attorney_fee=round(transfer_attorney, 2),
        bond_attorney_fee=round(bond_attorney, 2),
        attorney_disbursements=round(per_instruction + bond_disbursements, 2),
        deeds_office_fees=round(transfer_deeds + bond_deeds, 2),
        bank_initiation_fee=initiation,
        total=round(transfer_side + bond_attorney + bond_disbursements + bond_deeds + initiation, 2),
    )


def months_to_save(
    start: float, target: float, monthly: float, annual_return: float, limit: int
) -> int | None:
    # Months of saving `monthly` until `start` grows to `target`; None past `limit`
    # The results page mirrors this in savingsMonths (frontend/src/lib/format.ts)
    rate = (1 + annual_return) ** (1 / 12) - 1
    balance = start
    for month in range(limit + 1):
        if balance >= target:
            return month
        balance = balance * (1 + rate) + monthly
    return None


def wealth_projection(
    price: float,
    principal: float,
    annual_rate: float,
    monthly_repayment: float,
    monthly_owner_costs: float,
    monthly_rent: float,
    savings: float,
) -> tuple[list[float], list[float], int | None]:
    # Year-by-year wealth if you buy (equity after selling costs) or rent
    # (savings invested, plus or minus the monthly difference)
    rate = annual_rate / 12 / 100
    balance, value, rent, owner_costs, invested = principal, price, monthly_rent, monthly_owner_costs, savings
    buy = [round(value * (1 - SELLING_COSTS_SHARE) - balance)]
    renting = [round(invested)]
    break_even = None
    for year in range(1, PROJECTION_YEARS + 1):
        paid_buying = paid_renting = 0.0
        for _ in range(12):
            if balance > 0:
                balance = max(balance - (monthly_repayment - balance * rate), 0.0)
                paid_buying += monthly_repayment
            paid_buying += owner_costs
            paid_renting += rent
        # The renter invests whatever buying would have cost extra
        invested = invested * (1 + INVESTMENT_RETURN) + (paid_buying - paid_renting)
        value *= 1 + HOUSE_PRICE_GROWTH
        rent *= 1 + RENT_GROWTH
        owner_costs *= 1 + OWNER_COST_GROWTH
        buy.append(round(value * (1 - SELLING_COSTS_SHARE) - balance))
        renting.append(round(invested))
        if break_even is None and buy[-1] > renting[-1]:
            break_even = year
    return buy, renting, break_even
