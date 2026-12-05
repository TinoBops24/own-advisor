# Settings and scoring weights

from pydantic_settings import BaseSettings, SettingsConfigDict

# Chosen weights, not a standard
WEIGHTS = {
    "disposable_income": 0.40,
    "time_horizon": 0.25,
    "employment": 0.25,
    "rate_rise_comfort": 0.10,
}

# Chosen factor scores. Banks treat contract and self-employed income as less certain.
EMPLOYMENT_SCORES = {"permanent": 100.0, "contract": 50.0, "self_employed": 50.0}
# Answer to "if your repayment rose by R1 000, what would you do?"
RATE_RISE_SCORES = {"cover": 100.0, "cut_back": 50.0, "struggle": 0.0}

# Buy above 55; rent below 45
BUY_THRESHOLD = 55.0
RENT_THRESHOLD = 45.0

# Delete sessions after this many hours
SESSION_TTL_HOURS = 2

# Buying costs. Each table names its source; check them when the year turns.
VAT_RATE = 0.15

# SARS transfer duty, in force from 1 April 2025 and unchanged for 2026/27
# (upper bound, duty at the previous bound, rate on the amount above it)
TRANSFER_DUTY_BRACKETS = [
    (1_210_000, 0, 0.0),
    (1_663_800, 0, 0.03),
    (2_329_300, 13_614, 0.06),
    (2_994_800, 53_544, 0.08),
    (13_310_000, 106_784, 0.11),
    (float("inf"), 1_241_456, 0.13),
]

# Attorney's fee for a transfer (on the price) or a bond registration (on the bond):
# LSSA Guideline of Fees, Conveyancing: Conventional Deeds, effective 1 July 2026,
# Schedule column B, excluding VAT. Guideline fees; attorneys may charge differently.
# (upper bound, fee at the lower bound, lower bound, step, fee per step or part of one)
CONVEYANCING_FEE_BANDS = [
    (100_000, 6_875, 0, 1, 0),
    (500_000, 6_875, 100_000, 50_000, 1_100),
    (1_000_000, 15_675, 500_000, 100_000, 2_120),
    (5_000_000, 26_275, 1_000_000, 200_000, 2_120),
    (float("inf"), 68_675, 5_000_000, 1_000_000, 5_340),
]

# Deeds Office registration fees from 1 April 2026 (no VAT): (upper bound, fee)
# Source: schedule as published by mortgagecalculator.co.za and bond.co.za, which agree on every fee
DEEDS_TRANSFER_FEES = [
    (100_000, 50), (200_000, 114), (300_000, 727), (600_000, 956), (800_000, 1_346),
    (1_000_000, 1_546), (2_000_000, 1_738), (4_000_000, 2_408), (6_000_000, 2_922),
    (8_000_000, 3_480), (10_000_000, 4_068), (15_000_000, 4_844), (20_000_000, 5_818),
    (float("inf"), 7_751),
]
DEEDS_BOND_FEES = [
    (150_000, 561), (300_000, 727), (600_000, 956), (800_000, 1_346), (1_000_000, 1_546),
    (2_000_000, 1_738), (4_000_000, 2_408), (6_000_000, 2_922), (8_000_000, 3_480),
    (10_000_000, 4_068), (15_000_000, 4_844), (20_000_000, 5_818), (30_000_000, 6_781),
    (float("inf"), 9_690),
]

# Deeds Office lodgement fee per deed lodged, same schedule (a transfer and a bond are two)
DEEDS_LODGEMENT_FEE = 52

# Per attorney instruction (transfer, bond), excluding VAT
FICA_FEE_PER_PERSON = 375  # LSSA guideline, July 2026; assumes one buyer
# Assumption: postage, electronic instruction and search fees, low end of what conveyancers quote
ATTORNEY_SUNDRIES = 1_500

# Maximum initiation fee on a mortgage: National Credit Act regulation 42 as amended
# in 2015 (GN 1080), R5 250 plus VAT, which is what the banks charge
BANK_INITIATION_FEE = 6_037.50
# Maximum monthly service fee: National Credit Act regulation 44, R60 plus VAT
BANK_SERVICE_FEE = 69

# Running costs of owning
MAINTENANCE_SHARE = 0.01  # of the price, per year
# ponytail: municipal rates differ by municipality and have no national table, so the
# questionnaire asks for them; this rough share is used only when the answer is blank
RATES_FALLBACK_SHARE = 0.007  # of the price, per year
# ponytail: rough gross rental yield, used only when the similar-home rent is left blank;
# a real local rent is always better
RENT_FALLBACK_YIELD = 0.08  # of the price, per year

# Checks
BANK_REPAYMENT_LIMIT = 0.30  # banks usually cap the repayment at this share of gross income
RATE_STRESS_POINTS = 2.0
FIRST_HOME_FINANCE_INCOME_LIMIT = 22_000  # gross monthly household income

# Long-run comparison: chosen assumptions, not forecasts
PROJECTION_YEARS = 30
HOUSE_PRICE_GROWTH = 0.05
RENT_GROWTH = 0.06
OWNER_COST_GROWTH = 0.06  # levy, rates and maintenance
INVESTMENT_RETURN = 0.09  # what the renter earns on money not spent on buying
SELLING_COSTS_SHARE = 0.07  # agent's commission and other costs on resale

# Savings timeline, in today's rand: income, costs and the price are assumed to rise
# together, so only the savings' return above inflation counts
SAVINGS_REAL_RETURN = 0.02  # a savings account or money market fund after inflation
SAVINGS_SUGGESTED_SHARE = 0.5  # of the money left after current housing; keeps a buffer
SAVINGS_PLAN_MAX_MONTHS = 360


class Settings(BaseSettings):
    # Local .env or Azure app settings
    # Empty means not configured

    # Database
    database_url: str = ""

    # Document Intelligence
    doc_intelligence_endpoint: str = ""
    doc_intelligence_key: str = ""

    # Temporary blob upload
    blob_connection_string: str = ""
    blob_container_name: str = "statements"

    # LLM provider
    llm_provider: str = "cohere"
    llm_api_key: str = ""
    llm_base_url: str = ""
    llm_model: str = "command-a-03-2025"

    # Bond defaults
    # Single source for the prime rate; the website reads it from GET /rates
    # SARB held repo at 7.25% on 2026-11-19
    prime_rate: float = 10.75
    prime_checked: str = "2026-11-21"
    bond_margin: float = 0.0
    bond_term_years: int = 20

    # Frontend origin
    cors_origins: str = "http://localhost:3000"

    # API docs
    api_docs_enabled: bool = True

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
