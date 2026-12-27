import io
import re
from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.models.media import MediaAsset
from app.models.student import Student
from app.routers.deps import require_union_or_admin
from app.services.audit_service import record_audit

router = APIRouter(prefix="/media", tags=["Media"])

# Guard against decompression bombs (max ~16MP raw image)
Image.MAX_IMAGE_PIXELS = 16_000_000
MAX_IMAGE_DIMENSION = 2048

FORMAT_TO_META: dict[str, tuple[str, str]] = {
    "PNG": ("image/png", "png"),
    "JPEG": ("image/jpeg", "jpg"),
    "WEBP": ("image/webp", "webp"),
}


def _sanitize_filename(filename: str | None, fallback_ext: str) -> str:
    base = (filename or f"upload.{fallback_ext}").strip()
    base = base.replace("\\", "/").split("/")[-1]
    stem = re.sub(r"[^A-Za-z0-9_-]+", "_", base.rsplit(".", 1)[0])[:160].strip("_")
    return f"{stem or 'upload'}.{fallback_ext}"


def _decode_and_reencode_image(raw: bytes, max_bytes: int) -> tuple[bytes, str, str]:
    """
    Strictly validate image binary with Pillow (ignoring untrusted client Content-Type/extension),
    reject SVG/HTML/polyglots, cap dimensions, strip EXIF/metadata, and re-encode cleanly.
    """
    try:
        with Image.open(io.BytesIO(raw)) as probe:
            img_format = (probe.format or "").upper()
            if img_format not in FORMAT_TO_META:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="סוג קובץ לא נתמך. ניתן להעלות רק תמונות PNG, JPG או WEBP תקינות.",
                )
            probe.verify()

        with Image.open(io.BytesIO(raw)) as img:
            img_format = (img.format or "").upper()
            if img_format not in FORMAT_TO_META:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="סוג קובץ לא נתמך. ניתן להעלות רק תמונות PNG, JPG או WEBP תקינות.",
                )
            img.load()

            # Resize down safely if exceeding max dimension
            if img.width > MAX_IMAGE_DIMENSION or img.height > MAX_IMAGE_DIMENSION:
                img.thumbnail((MAX_IMAGE_DIMENSION, MAX_IMAGE_DIMENSION))

            # Build clean pixel-only image to strip EXIF, ICC, comments, and embedded payloads
            if img_format == "JPEG":
                clean_img = img.convert("RGB")
            elif img.mode not in ("RGB", "RGBA"):
                clean_img = img.convert("RGBA" if "A" in img.getbands() else "RGB")
            else:
                clean_img = img.copy()

            out = io.BytesIO()
            if img_format == "JPEG":
                clean_img.save(out, format="JPEG", quality=86, optimize=True)
            elif img_format == "PNG":
                clean_img.save(out, format="PNG", optimize=True)
            else:
                clean_img.save(out, format="WEBP", quality=85, method=4)

            cleaned_bytes = out.getvalue()
            if len(cleaned_bytes) > max_bytes:
                raise HTTPException(
                    status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                    detail="גודל התמונה לאחר עיבוד חורג מהמותר (מקסימום 2MB).",
                )

            mime_type, ext = FORMAT_TO_META[img_format]
            return cleaned_bytes, mime_type, ext
    except HTTPException:
        raise
    except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="תוכן הקובץ אינו תואם לתמונה תקינה (PNG, JPG או WEBP).",
        ) from exc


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
    summary="Upload and sanitize PNG/JPG/WEBP image (max 2MB) into persistent PostgreSQL media_assets table",
)
async def upload_media(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    actor: Student = Depends(require_union_or_admin),
) -> MediaUploadResponse:
    settings = get_settings()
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

    cleaned_bytes, normalized_mime, safe_ext = _decode_and_reencode_image(
        raw, settings.max_upload_bytes
    )
    safe_name = _sanitize_filename(file.filename, safe_ext)

    asset = MediaAsset(
        content_type=normalized_mime,
        data=cleaned_bytes,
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
            "size_bytes": len(cleaned_bytes),
        },
    )
    db.commit()
    db.refresh(asset)

    return MediaUploadResponse(
        id=asset.id,
        url=f"/api/v1/media/{asset.id}",
        content_type=asset.content_type,
        size_bytes=len(cleaned_bytes),
        filename=asset.filename,
    )


@router.get(
    "/{media_id}",
    summary="Serve persistent media asset with immutable caching, nosniff, and sandbox CSP",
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
            "Content-Security-Policy": "default-src 'none'; sandbox",
        },
    )
