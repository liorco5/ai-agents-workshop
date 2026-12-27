from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.campus import Campus
from app.models.event import Event
from app.models.student import Student, UserRole
from app.routers.deps import (
    get_optional_student,
    parse_campus_header,
    require_union_or_admin,
    resolve_scoped_campus_id,
)
from app.schemas.portal import EventCreate, EventResponse, EventUpdate
from app.services.audit_service import record_audit

router = APIRouter(prefix="/events", tags=["Events"])


@router.get(
    "",
    response_model=list[EventResponse],
    summary="List campus events",
)
def list_events(
    campus_id: int | None = Query(default=None),
    header_campus_id: int | None = Depends(parse_campus_header),
    db: Session = Depends(get_db),
    current_user: Student | None = Depends(get_optional_student),
) -> list[EventResponse]:
    scoped_campus_id = resolve_scoped_campus_id(
        db,
        current_user=current_user,
        requested_campus_id=campus_id,
        header_campus_id=header_campus_id,
        allow_none_for_admin=True,
        allow_public_active_only=True,
    )
    stmt = select(Event).order_by(Event.created_at.desc(), Event.id.desc())
    if scoped_campus_id is not None:
        stmt = stmt.where(Event.campus_id == scoped_campus_id)

    rows = db.scalars(stmt).all()
    return [EventResponse.model_validate(row) for row in rows]


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new campus event (union_manager for own campus or super_admin for any campus)",
)
def create_event(
    payload: EventCreate,
    campus_id: int | None = Query(default=None),
    header_campus_id: int | None = Depends(parse_campus_header),
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> EventResponse:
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
            detail="יש לשייך קמפוס לפני יצירת אירוע",
        )

    if db.get(Campus, target_campus_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפוס המבוקש לא נמצא",
        )

    event = Event(
        campus_id=target_campus_id,
        title=payload.title.strip(),
        description=payload.description.strip(),
        date_text=payload.date_text.strip(),
        location=payload.location.strip(),
        image_url=payload.image_url.strip()
        if payload.image_url and payload.image_url.strip()
        else None,
    )
    db.add(event)
    db.flush()

    record_audit(
        db,
        actor=current_user,
        action="event.create",
        entity_type="event",
        entity_id=event.id,
        details={"title": event.title, "campus_id": event.campus_id},
    )
    db.commit()
    db.refresh(event)
    return EventResponse.model_validate(event)


@router.patch(
    "/{event_id}",
    response_model=EventResponse,
    summary="Edit an existing campus event",
)
def update_event(
    event_id: int,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> EventResponse:
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="האירוע המבוקש לא נמצא",
        )

    if (
        current_user.role != UserRole.SUPER_ADMIN.value
        and event.campus_id != current_user.campus_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="אין הרשאה לערוך אירועים של קמפוס אחר",
        )

    updates = payload.model_dump(exclude_unset=True)
    for field in ("title", "description", "date_text", "location"):
        if field in updates and updates[field] is not None:
            setattr(event, field, updates[field].strip())
    if "image_url" in updates:
        val = updates["image_url"]
        event.image_url = val.strip() if val and val.strip() else None

    db.add(event)
    record_audit(
        db,
        actor=current_user,
        action="event.update",
        entity_type="event",
        entity_id=event.id,
        details={"title": event.title, "fields": sorted(updates.keys())},
    )
    db.commit()
    db.refresh(event)
    return EventResponse.model_validate(event)


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a campus event",
)
def delete_event(
    event_id: int,
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> None:
    event = db.get(Event, event_id)
    if event is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="האירוע המבוקש לא נמצא",
        )

    if (
        current_user.role != UserRole.SUPER_ADMIN.value
        and event.campus_id != current_user.campus_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="אין הרשאה למחוק אירועים של קמפוס אחר",
        )

    title = event.title
    campus_id = event.campus_id
    db.delete(event)
    record_audit(
        db,
        actor=current_user,
        action="event.delete",
        entity_type="event",
        entity_id=event_id,
        details={"title": title, "campus_id": campus_id},
    )
    db.commit()
