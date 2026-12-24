from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.agents.hooks import register_agent_hooks
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.db.seed import seed_initial_data
import app.models  # noqa: F401 - ensures SQLAlchemy registers all models
from app.routers import auth, campaigns, demands

logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize database schema, seed demo data, and register agent event hooks."""
    Base.metadata.create_all(bind=engine)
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
            "Student Power MVP 1 API — Student purchasing-power demand aggregation "
            "platform built as a modular monolith ready for LangGraph AI agents."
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
    application.include_router(campaigns.router, prefix=api_prefix)
    application.include_router(demands.router, prefix=api_prefix)

    @application.get("/health", tags=["System"])
    def health_check() -> dict[str, str]:
        return {"status": "ok", "service": settings.app_name}

    return application


app = create_app()
