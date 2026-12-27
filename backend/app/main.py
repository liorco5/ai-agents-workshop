from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging

from fastapi import Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.agents.hooks import register_agent_hooks
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine, get_db
from app.db.migrations import ensure_schema_upgrades
from app.db.seed import seed_initial_data
import app.models  # noqa: F401 - ensures SQLAlchemy registers all models
from app.routers import (
    agents,
    announcements,
    auth,
    benefits,
    campaigns,
    campuses,
    demands,
    events,
    exports,
    media,
    site_config,
    stats,
    users,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("student_power.api")


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize/upgrade database schema safely, bootstrap admin & campuses, and register agent hooks."""
    Base.metadata.create_all(bind=engine)
    ensure_schema_upgrades(engine)
    register_agent_hooks()

    db = SessionLocal()
    try:
        seed_initial_data(db)
    finally:
        db.close()

    yield


def create_app() -> FastAPI:
    settings = get_settings()

    # Disable Swagger/ReDoc/OpenAPI endpoints in production (ENV=production or RENDER=true)
    docs_url = None if settings.is_production else "/docs"
    redoc_url = None if settings.is_production else "/redoc"
    openapi_url = None if settings.is_production else "/openapi.json"

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Student Power Production API — Multi-tenant Hebrew RTL student platform "
            "with strict 3-role RBAC, Digital QR Vouchers, Persistent Media, CSV Exports, "
            "Multi-Agent Command Center, and Audit Logs."
        ),
        docs_url=docs_url,
        redoc_url=redoc_url,
        openapi_url=openapi_url,
        lifespan=lifespan,
    )

    @application.exception_handler(Exception)
    async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
        # Log server-side cleanly; never leak raw Python stack traces or DB internals to clients.
        logger.exception("Unhandled server exception: %s", type(exc).__name__)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "אירעה שגיאה פנימית בשרת. אנא נסו שוב מאוחר יותר."},
        )

    @application.middleware("http")
    async def security_headers_middleware(request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers.setdefault(
            "Strict-Transport-Security",
            "max-age=31536000; includeSubDomains",
        )
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault(
            "Referrer-Policy", "strict-origin-when-cross-origin"
        )
        response.headers.setdefault(
            "Permissions-Policy",
            "camera=(self), microphone=(), geolocation=(), payment=()",
        )
        # Preserve stricter sandbox CSP on /media/{id} and Swagger docs in dev
        if "Content-Security-Policy" not in response.headers and not request.url.path.startswith(
            ("/docs", "/redoc", "/openapi.json")
        ):
            response.headers["Content-Security-Policy"] = (
                "default-src 'none'; frame-ancestors 'none'"
            )
        return response

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origin_list,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "Accept", "X-Campus-Id"],
    )

    api_prefix = "/api/v1"
    application.include_router(auth.router, prefix=api_prefix)
    application.include_router(media.router, prefix=api_prefix)
    application.include_router(exports.router, prefix=api_prefix)
    application.include_router(site_config.public_site_config_router, prefix=api_prefix)
    application.include_router(site_config.admin_site_config_router, prefix=api_prefix)
    application.include_router(agents.router, prefix=api_prefix)
    application.include_router(stats.public_stats_router, prefix=api_prefix)
    application.include_router(stats.union_stats_router, prefix=api_prefix)
    application.include_router(stats.admin_stats_router, prefix=api_prefix)
    application.include_router(campuses.router, prefix=api_prefix)
    application.include_router(announcements.router, prefix=api_prefix)
    application.include_router(events.router, prefix=api_prefix)
    application.include_router(benefits.benefits_router, prefix=api_prefix)
    application.include_router(benefits.redemptions_router, prefix=api_prefix)
    application.include_router(campaigns.router, prefix=api_prefix)
    application.include_router(demands.router, prefix=api_prefix)
    application.include_router(users.users_router, prefix=api_prefix)
    application.include_router(users.admin_router, prefix=api_prefix)

    def _verify_db_health(db: Session) -> dict[str, str]:
        try:
            db.execute(text("SELECT 1"))
        except Exception as exc:
            logger.exception("Database health check failed")
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="Database connectivity check failed",
            ) from exc
        return {
            "status": "ok",
            "service": settings.app_name,
            "version": settings.app_version,
        }

    @application.get("/health", tags=["System"])
    def health_check(db: Session = Depends(get_db)) -> dict[str, str]:
        return _verify_db_health(db)

    @application.get(f"{api_prefix}/health", tags=["System"])
    def api_health_check(db: Session = Depends(get_db)) -> dict[str, str]:
        return _verify_db_health(db)

    return application


app = create_app()
