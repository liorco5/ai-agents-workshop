from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agents.hooks import register_agent_hooks
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.db.migrations import ensure_schema_upgrades
from app.db.seed import seed_initial_data
import app.models  # noqa: F401 - ensures SQLAlchemy registers all models
from app.routers import (
    announcements,
    auth,
    benefits,
    campaigns,
    campuses,
    demands,
    events,
    media,
    stats,
    users,
)

logging.basicConfig(level=logging.INFO)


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

    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description=(
            "Student Power Production API — Multi-tenant Hebrew RTL student platform "
            "with strict 3-role RBAC, Digital QR Vouchers, Media Upload, Live Stats, and Audit Logs."
        ),
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    api_prefix = "/api/v1"
    application.include_router(auth.router, prefix=api_prefix)
    application.include_router(media.router, prefix=api_prefix)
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

    @application.get("/health", tags=["System"])
    def health_check() -> dict[str, str]:
        return {"status": "ok", "service": settings.app_name, "version": settings.app_version}

    return application


app = create_app()
