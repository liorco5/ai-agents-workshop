from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.announcement import Announcement
from app.models.campus import Campus
from app.models.student import Student, UserRole
from app.routers.deps import (
    get_optional_student,
    parse_campus_header,
    require_union_or_admin,
    resolve_scoped_campus_id,
)
from app.schemas.portal import (
    AnnouncementCreate,
    AnnouncementResponse,
    AnnouncementUpdate,
)
from app.services.audit_service import record_audit

router = APIRouter(prefix="/announcements", tags=["Announcements"])


@router.get(
    "",
    response_model=list[AnnouncementResponse],
    summary="List union notice board announcements (pinned first, newest first)",
)
def list_announcements(
    campus_id: int | None = Query(default=None),
    header_campus_id: int | None = Depends(parse_campus_header),
    db: Session = Depends(get_db),
    current_user: Student | None = Depends(get_optional_student),
) -> list[AnnouncementResponse]:
    scoped_campus_id = resolve_scoped_campus_id(
        db,
        current_user=current_user,
        requested_campus_id=campus_id,
        header_campus_id=header_campus_id,
        allow_none_for_admin=True,
        allow_public_active_only=True,
    )
    stmt = select(Announcement).order_by(
        Announcement.pinned.desc(),
        Announcement.created_at.desc(),
        Announcement.id.desc(),
    )
    if scoped_campus_id is not None:
        stmt = stmt.where(Announcement.campus_id == scoped_campus_id)

    rows = db.scalars(stmt).all()
    return [AnnouncementResponse.model_validate(row) for row in rows]


@router.post(
    "",
    response_model=AnnouncementResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Publish a new union announcement (union_manager for own campus or super_admin for any campus)",
)
def create_announcement(
    payload: AnnouncementCreate,
    campus_id: int | None = Query(default=None),
    header_campus_id: int | None = Depends(parse_campus_header),
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> AnnouncementResponse:
    effective_requested = payload.campus_id if payload.campus_id is not None else campus_id
    target_campus_id = resolve_scoped_campus_id(
        db,
        current_user=current_user,
        requested_campus_id=effective_requested,
        header_campus_id=header_campus_id,
        allow_none_for_admin=False,
    )

    if target_campus_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="יש לשייך קמפוס לפני פרסום הודעה",
        )

    if db.get(Campus, target_campus_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפוס המבוקש לא נמצא",
        )

    item = Announcement(
        campus_id=target_campus_id,
        author_id=current_user.id,
        title=payload.title.strip(),
        body=payload.body.strip(),
        tag=payload.tag.strip(),
        pinned=payload.pinned,
        image_url=payload.image_url.strip()
        if payload.image_url and payload.image_url.strip()
        else None,
    )
    db.add(item)
    db.flush()

    record_audit(
        db,
        actor=current_user,
        action="announcement.create",
        entity_type="announcement",
        entity_id=item.id,
        details={"title": item.title, "campus_id": item.campus_id, "pinned": item.pinned},
    )
    db.commit()
    db.refresh(item)
    return AnnouncementResponse.model_validate(item)


@router.patch(
    "/{announcement_id}",
    response_model=AnnouncementResponse,
    summary="Update or pin/unpin a union announcement",
)
def update_announcement(
    announcement_id: int,
    payload: AnnouncementUpdate,
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> AnnouncementResponse:
    item = db.get(Announcement, announcement_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ההודעה המבוקשת לא נמצאה",
        )

    if (
        current_user.role != UserRole.SUPER_ADMIN.value
        and item.campus_id != current_user.campus_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="אין הרשאה לערוך הודעות של קמפוס אחר",
        )

    updates = payload.model_dump(exclude_unset=True)
    for field in ("title", "body", "tag"):
        if field in updates and updates[field] is not None:
            setattr(item, field, updates[field].strip())
    if "pinned" in updates and updates["pinned"] is not None:
        item.pinned = updates["pinned"]
    if "image_url" in updates:
        val = updates["image_url"]
        item.image_url = val.strip() if val and val.strip() else None
    item.updated_at = datetime.now(timezone.utc)

    db.add(item)
    record_audit(
        db,
        actor=current_user,
        action="announcement.update",
        entity_type="announcement",
        entity_id=item.id,
        details={"title": item.title, "fields": sorted(updates.keys())},
    )
    db.commit()
    db.refresh(item)
    return AnnouncementResponse.model_validate(item)


@router.delete(
    "/{announcement_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a union announcement",
)
def delete_announcement(
    announcement_id: int,
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> None:
    item = db.get(Announcement, announcement_id)
    if item is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ההודעה המבוקשת לא נמצאה",
        )

    if (
        current_user.role != UserRole.SUPER_ADMIN.value
        and item.campus_id != current_user.campus_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="אין הרשאה למחוק הודעות של קמפוס אחר",
        )

    title = item.title
    campus_id = item.campus_id
    db.delete(item)
    record_audit(
        db,
        actor=current_user,
        action="announcement.delete",
        entity_type="announcement",
        entity_id=announcement_id,
        details={"title": title, "campus_id": campus_id},
    )
    db.commit()
