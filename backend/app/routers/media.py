import re
from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.media import MediaAsset
from app.models.student import Student
from app.routers.deps import require_union_or_admin
from app.services.audit_service import record_audit

router = APIRouter(prefix="/media", tags=["Media"])

ALLOWED_MIME_TYPES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
}


def _matches_image_signature(content_type: str, raw: bytes) -> bool:
    """Verify binary magic bytes match declared image MIME type."""
    if content_type == "image/png":
        return raw.startswith(b"\x89PNG\r\n\x1a\n")
    if content_type in ("image/jpeg", "image/jpg"):
        return raw.startswith(b"\xff\xd8\xff")
    if content_type == "image/webp":
        return len(raw) >= 12 and raw[:4] == b"RIFF" and raw[8:12] == b"WEBP"
    return False


def _sanitize_filename(filename: str | None, fallback_ext: str) -> str:
    base = (filename or f"upload.{fallback_ext}").strip()
    base = base.replace("\\", "/").split("/")[-1]
    cleaned = re.sub(r"[^A-Za-z0-9._-]+", "_", base)[:200]
    return cleaned or f"upload.{fallback_ext}"


class MediaUploadResponse(BaseModel):
    id: int
    url: str
    content_type: str
    size_bytes: int
    filename: str


@router.post(
    "/upload",
    response_model=MediaUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload PNG/JPG/WEBP image (max 2MB) into persistent PostgreSQL media_assets table",
)
async def upload_media(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    actor: Student = Depends(require_union_or_admin),
) -> MediaUploadResponse:
    settings = get_settings()
    raw_content_type = (file.content_type or "").lower().strip()
    if raw_content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="סוג קובץ לא נתמך. ניתן להעלות רק תמונות PNG, JPG או WEBP.",
        )

    normalized_mime = (
        "image/jpeg" if raw_content_type == "image/jpg" else raw_content_type
    )
    raw = await file.read(settings.max_upload_bytes + 1)
    if not raw:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="קובץ התמונה ריק",
        )
    if len(raw) > settings.max_upload_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="גודל התמונה חורג מהמותר (מקסימום 2MB).",
        )
    if not _matches_image_signature(normalized_mime, raw):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="תוכן הקובץ אינו תואם לתמונה תקינה (PNG, JPG או WEBP).",
        )

    safe_name = _sanitize_filename(file.filename, ALLOWED_MIME_TYPES[raw_content_type])
    asset = MediaAsset(
        content_type=normalized_mime,
        data=raw,
        filename=safe_name,
        uploaded_by_id=actor.id,
    )
    db.add(asset)
    db.flush()

    record_audit(
        db,
        actor=actor,
        action="media.upload",
        entity_type="media_asset",
        entity_id=asset.id,
        details={
            "filename": safe_name,
            "content_type": normalized_mime,
            "size_bytes": len(raw),
        },
    )
    db.commit()
    db.refresh(asset)

    return MediaUploadResponse(
        id=asset.id,
        url=f"/api/v1/media/{asset.id}",
        content_type=asset.content_type,
        size_bytes=len(raw),
        filename=asset.filename,
    )


@router.get(
    "/{media_id}",
    summary="Serve persistent media asset with immutable 1-year browser caching",
)
def get_media_asset(
    media_id: int,
    db: Session = Depends(get_db),
) -> Response:
    asset = db.get(MediaAsset, media_id)
    if asset is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="קובץ המדיה המבוקש לא נמצא",
        )
    return Response(
        content=asset.data,
        media_type=asset.content_type,
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
        },
    )
