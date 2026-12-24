import base64
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from pydantic import BaseModel

from app.core.config import get_settings
from app.models.student import Student
from app.routers.deps import require_union_or_admin

router = APIRouter(prefix="/media", tags=["Media"])

ALLOWED_MIME_TYPES = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
}


class MediaUploadResponse(BaseModel):
    url: str
    content_type: str
    size_bytes: int


@router.post(
    "/upload",
    response_model=MediaUploadResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload PNG/JPG/WEBP image (max 3MB) for banners, announcements, events, or benefits",
)
async def upload_media(
    file: UploadFile = File(...),
    _actor: Student = Depends(require_union_or_admin),
) -> MediaUploadResponse:
    settings = get_settings()
    content_type = (file.content_type or "").lower()
    if content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="סוג קובץ לא נתמך. ניתן להעלות רק תמונות PNG, JPG או WEBP.",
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
            detail="גודל התמונה חורג מהמותר (מקסימום 3MB).",
        )

    encoded = base64.b64encode(raw).decode("ascii")
    data_uri = f"data:{content_type};base64,{encoded}"
    return MediaUploadResponse(
        url=data_uri,
        content_type=content_type,
        size_bytes=len(raw),
    )
