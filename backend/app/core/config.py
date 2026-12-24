from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "Student Power API"
    app_version: str = "0.1.0"
    environment: str = "development"

    # SQLite locally; drop-in compatible with PostgreSQL via DATABASE_URL
    database_url: str = "sqlite:///./student_power.db"

    # JWT configuration
    jwt_secret_key: str = "dev-only-student-power-secret-key-change-in-production"
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    # CORS origins (comma-separated string)
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"

    # Default business configuration
    default_campus: str = "המכללה האקדמית תל אביב-יפו"
    default_campaign_threshold: int = 50

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
