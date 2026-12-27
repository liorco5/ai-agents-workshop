from functools import lru_cache
from dotenv import load_dotenv
from pydantic import AliasChoices, Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

# Load .env into os.environ for local development while letting platform env vars take precedence.
load_dotenv()

DEV_DEFAULT_SECRET_KEY = "dev-only-student-power-secret-key-change-in-production"
MIN_PRODUCTION_SECRET_LEN = 32


def normalize_database_url(url: str) -> str:
    """Normalize legacy postgres:// URLs (e.g. Render) to SQLAlchemy-compatible postgresql://."""
    cleaned = url.strip()
    if cleaned.startswith("postgres://"):
        return cleaned.replace("postgres://", "postgresql://", 1)
    return cleaned


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env file."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        populate_by_name=True,
    )

    app_name: str = "Student Power API"
    app_version: str = "1.0.0"
    environment: str = Field(
        default="development",
        validation_alias=AliasChoices("ENV", "ENVIRONMENT", "environment"),
    )
    is_render: bool = Field(
        default=False,
        validation_alias=AliasChoices("RENDER", "render"),
    )

    # SQLite locally; PostgreSQL via DATABASE_URL on Render
    database_url: str = Field(
        default="sqlite:///./student_power.db",
        validation_alias=AliasChoices("DATABASE_URL", "database_url"),
    )

    # JWT configuration (reads SECRET_KEY in production; dev fallback locally)
    secret_key: str = Field(
        default=DEV_DEFAULT_SECRET_KEY,
        validation_alias=AliasChoices("SECRET_KEY", "JWT_SECRET_KEY", "secret_key"),
    )
    jwt_algorithm: str = "HS256"
    access_token_expire_minutes: int = 60 * 24 * 7  # 7 days

    # CORS origins (comma-separated string, defaulting to local Vite dev server)
    allowed_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173",
        validation_alias=AliasChoices("ALLOWED_ORIGINS", "CORS_ORIGINS", "allowed_origins"),
    )

    # Production Super Admin bootstrap credentials
    admin_email: str | None = Field(
        default=None,
        validation_alias=AliasChoices("ADMIN_EMAIL", "admin_email"),
    )
    admin_password: str | None = Field(
        default=None,
        validation_alias=AliasChoices("ADMIN_PASSWORD", "admin_password"),
    )

    # Multi-Agent Gemini LLM configuration (optional at boot; graceful error if missing at run time)
    gemini_api_key: str | None = Field(
        default=None,
        validation_alias=AliasChoices("GEMINI_API_KEY", "gemini_api_key"),
    )
    gemini_model: str = Field(
        default="gemini-2.5-flash",
        validation_alias=AliasChoices("GEMINI_MODEL", "gemini_model"),
    )

    # Default business configuration
    default_campus: str = "המכללה האקדמית תל אביב-יפו"
    default_campaign_threshold: int = 50
    max_upload_bytes: int = 2 * 1024 * 1024  # 2 MB

    @field_validator("database_url", mode="before")
    @classmethod
    def _normalize_db_url(cls, value: str | None) -> str:
        if not value or not str(value).strip():
            return "sqlite:///./student_power.db"
        return normalize_database_url(str(value))

    @property
    def is_production(self) -> bool:
        return self.environment.strip().lower() == "production" or bool(self.is_render)

    @property
    def allowed_origin_list(self) -> list[str]:
        origins = [
            origin.strip().rstrip("/")
            for origin in self.allowed_origins.split(",")
            if origin.strip() and origin.strip() != "*"
        ]
        return origins or ["http://localhost:5173"]

    @model_validator(mode="after")
    def _fail_fast_production_secrets(self) -> "Settings":
        if self.is_production:
            key = (self.secret_key or "").strip()
            if (
                not key
                or key == DEV_DEFAULT_SECRET_KEY
                or len(key) < MIN_PRODUCTION_SECRET_LEN
            ):
                raise ValueError(
                    "Production startup refused: SECRET_KEY must be a strong non-default secret "
                    f"of at least {MIN_PRODUCTION_SECRET_LEN} characters when ENV=production or RENDER=true."
                )
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
