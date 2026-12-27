from datetime import datetime, timezone
import json
from typing import Any

from fastapi import APIRouter, Depends, Response
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.site_config import SiteConfig
from app.models.student import Student
from app.routers.deps import require_super_admin
from app.schemas.site_config import (
    SiteConfigPayload,
    SiteConfigResponse,
    SitePagesConfig,
    SiteThemeConfig,
    get_default_site_config,
)
from app.services.audit_service import record_audit

public_site_config_router = APIRouter(tags=["Site CMS"])
admin_site_config_router = APIRouter(prefix="/admin", tags=["Site CMS (Admin)"])

DEFAULT_ROW_ID = "default"


def _deep_merge(base: dict[str, Any], override: dict[str, Any]) -> dict[str, Any]:
    merged = dict(base)
    for key, value in override.items():
        if isinstance(value, dict) and isinstance(merged.get(key), dict):
            merged[key] = _deep_merge(merged[key], value)
        else:
            merged[key] = value
    return merged


def _build_merged_response(row: SiteConfig | None) -> SiteConfigResponse:
    defaults = get_default_site_config()
    if row is None:
        return SiteConfigResponse(
            theme=defaults.theme,
            pages=defaults.pages,
            updated_at=None,
            updated_by_id=None,
        )

    try:
        stored_theme = json.loads(row.theme_json or "{}")
        if not isinstance(stored_theme, dict):
            stored_theme = {}
    except json.JSONDecodeError:
        stored_theme = {}

    try:
        stored_pages = json.loads(row.pages_json or "{}")
        if not isinstance(stored_pages, dict):
            stored_pages = {}
    except json.JSONDecodeError:
        stored_pages = {}

    merged_theme_dict = _deep_merge(defaults.theme.model_dump(), stored_theme)
    merged_pages_dict = _deep_merge(defaults.pages.model_dump(), stored_pages)

    theme = SiteThemeConfig.model_validate(merged_theme_dict)
    pages = SitePagesConfig.model_validate(merged_pages_dict)

    return SiteConfigResponse(
        theme=theme,
        pages=pages,
        updated_at=row.updated_at,
        updated_by_id=row.updated_by_id,
    )


@public_site_config_router.get("/site-config", response_model=SiteConfigResponse)
def get_public_site_config(
    response: Response,
    db: Session = Depends(get_db),
) -> SiteConfigResponse:
    """Public endpoint returning active site visual theme & all-pages CMS copy."""
    response.headers["Cache-Control"] = "public, max-age=5, must-revalidate"
    row = db.query(SiteConfig).filter(SiteConfig.id == DEFAULT_ROW_ID).first()
    return _build_merged_response(row)


@admin_site_config_router.put("/site-config", response_model=SiteConfigResponse)
def update_site_config(
    payload: SiteConfigPayload,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> SiteConfigResponse:
    """Save and publish updated visual theme & page copy (super_admin only)."""
    row = db.query(SiteConfig).filter(SiteConfig.id == DEFAULT_ROW_ID).first()
    theme_str = json.dumps(payload.theme.model_dump(), ensure_ascii=False)
    pages_str = json.dumps(payload.pages.model_dump(), ensure_ascii=False)
    now = datetime.now(timezone.utc)

    if row is None:
        row = SiteConfig(
            id=DEFAULT_ROW_ID,
            theme_json=theme_str,
            pages_json=pages_str,
            updated_at=now,
            updated_by_id=admin.id,
        )
        db.add(row)
    else:
        row.theme_json = theme_str
        row.pages_json = pages_str
        row.updated_at = now
        row.updated_by_id = admin.id

    record_audit(
        db,
        actor=admin,
        action="site_config.update",
        entity_type="site_config",
        entity_id=DEFAULT_ROW_ID,
        details={
            "primary_color": payload.theme.primary_color,
            "dark_band_color": payload.theme.dark_band_color,
            "accent_color": payload.theme.accent_color,
            "canvas_color": payload.theme.canvas_color,
            "hero_style": payload.theme.hero_style,
            "show_marquee": payload.theme.show_marquee,
        },
    )
    db.commit()
    db.refresh(row)
    return _build_merged_response(row)


@admin_site_config_router.post("/site-config/reset", response_model=SiteConfigResponse)
def reset_site_config(
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> SiteConfigResponse:
    """Restore factory-default visual theme and all-pages copy (super_admin only)."""
    defaults = get_default_site_config()
    row = db.query(SiteConfig).filter(SiteConfig.id == DEFAULT_ROW_ID).first()
    theme_str = json.dumps(defaults.theme.model_dump(), ensure_ascii=False)
    pages_str = json.dumps(defaults.pages.model_dump(), ensure_ascii=False)
    now = datetime.now(timezone.utc)

    if row is None:
        row = SiteConfig(
            id=DEFAULT_ROW_ID,
            theme_json=theme_str,
            pages_json=pages_str,
            updated_at=now,
            updated_by_id=admin.id,
        )
        db.add(row)
    else:
        row.theme_json = theme_str
        row.pages_json = pages_str
        row.updated_at = now
        row.updated_by_id = admin.id

    record_audit(
        db,
        actor=admin,
        action="site_config.reset",
        entity_type="site_config",
        entity_id=DEFAULT_ROW_ID,
        details={"reset": True},
    )
    db.commit()
    db.refresh(row)
    return _build_merged_response(row)
