from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "Sentinel AI"
    app_version: str = "0.1.0"
    environment: str = "development"
    database_url: str = "sqlite:///./sentinel.db"
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173"
    llm_base_url: str = ""
    llm_api_key: str = ""
    llm_model: str = ""
    llm_timeout_seconds: float = 20.0
    reputation_provider: str = "none"
    safe_browsing_key: str = ""
    enable_dns_check: bool = True
    dns_timeout_seconds: float = 2.5
    model_config = SettingsConfigDict(env_file=".env", env_prefix="SENTINEL_", extra="ignore", case_sensitive=False)

    @property
    def cors_origin_list(self) -> list[str]:
        return [item.strip() for item in self.cors_origins.split(",") if item.strip()]

    @property
    def llm_enabled(self) -> bool:
        return bool(self.llm_base_url and self.llm_model)

@lru_cache
def get_settings() -> Settings:
    return Settings()
