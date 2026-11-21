# Settings and scoring weights

from pydantic_settings import BaseSettings, SettingsConfigDict

# Chosen weights, not a standard
WEIGHTS = {
    "disposable_income": 0.40,
    "time_horizon": 0.25,
    "job_city_stability": 0.25,
    "risk_appetite": 0.10,
}

# Buy above 55; rent below 45
BUY_THRESHOLD = 55.0
RENT_THRESHOLD = 45.0

# Delete sessions after this many hours
SESSION_TTL_HOURS = 2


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
