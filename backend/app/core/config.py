from functools import lru_cache
from urllib.parse import quote_plus

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Environment-driven application settings."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "QueueSense AI API"
    environment: str = "development"
    db_host: str = "localhost"
    db_port: int = 3306
    db_name: str = "queuesense_ai"
    db_user: str = "queuesense_user"
    db_password: str | None = None
    cors_origins: list[str] = ["http://localhost:5173", "http://127.0.0.1:5173"]
    checkin_ttl_minutes: int = 45

    @property
    def database_url(self) -> str:
        password = quote_plus(self.db_password or "")
        return f"mysql+pymysql://{quote_plus(self.db_user)}:{password}@{self.db_host}:{self.db_port}/{self.db_name}"

    @property
    def database_configured(self) -> bool:
        return bool(self.db_host and self.db_name and self.db_user and self.db_password)

    @field_validator("cors_origins", mode="before")
    @classmethod
    def parse_cors_origins(cls, value: str | list[str]) -> list[str]:
        if isinstance(value, str):
            return [origin.strip() for origin in value.split(",") if origin.strip()]
        return value

    @field_validator("checkin_ttl_minutes")
    @classmethod
    def validate_ttl(cls, value: int) -> int:
        if not 1 <= value <= 24 * 60:
            raise ValueError("checkin_ttl_minutes must be between 1 and 1440")
        return value


@lru_cache
def get_settings() -> Settings:
    return Settings()
