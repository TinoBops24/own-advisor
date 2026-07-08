# Settings and scoring weights.

from pydantic_settings import BaseSettings, SettingsConfigDict

# Chosen weights, not a standard.
WEIGHTS = {
    "income_stability": 0.25,
    "time_horizon": 0.25,
    "savings_capacity": 0.20,
    "debt_ratio": 0.20,
    "risk_appetite": 0.10,
}

# Buy above 55. Rent below 45.
BUY_THRESHOLD = 55.0
RENT_THRESHOLD = 45.0

# Delete sessions after this many hours.
SESSION_TTL_HOURS = 24


class Settings(BaseSettings):
    # Local .env or Azure app settings.
    # Empty means not configured.

    # Database.
    database_url: str = ""

    # Document Intelligence.
    doc_intelligence_endpoint: str = ""
    doc_intelligence_key: str = ""

    # Temporary blob upload.
    blob_connection_string: str = ""
    blob_container_name: str = "statements"

    # LLM provider.
    llm_provider: str = "cohere"
    llm_api_key: str = ""
    llm_base_url: str = ""
    llm_model: str = "command-a-03-2025"

    # Bond defaults.
    # SARB checked 2026-07-08.
    prime_rate: float = 10.50
    bond_margin: float = 0.0
    bond_term_years: int = 20

    # Frontend origin.
    cors_origins: list[str] = ["http://localhost:3000"]

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")


settings = Settings()
