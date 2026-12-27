from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.benefit import Benefit
from app.models.campus import Campus
from app.models.student import Student, UserRole
from app.routers.deps import (
    get_optional_student,
    require_super_admin,
    require_union_or_admin,
)
from app.schemas.campus import CampusCreate, CampusResponse, CampusUpdate
from app.services.audit_service import record_audit

router = APIRouter(prefix="/campuses", tags=["Campuses"])


@router.get(
    "",
    response_model=list[CampusResponse],
    summary="List campuses (public returns active only; super_admin may pass include_inactive=true)",
)
def list_campuses(
    include_inactive: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: Student | None = Depends(get_optional_student),
) -> list[CampusResponse]:
    stmt = select(Campus).order_by(Campus.id.asc())
    can_see_inactive = (
        include_inactive
        and current_user is not None
        and current_user.role == UserRole.SUPER_ADMIN.value
    )
    if not can_see_inactive:
        stmt = stmt.where(Campus.is_active.is_(True))

    campuses = db.scalars(stmt).all()
    return [CampusResponse.model_validate(c) for c in campuses]


@router.get(
    "/{campus_id}",
    response_model=CampusResponse,
    summary="Get a single campus by ID",
)
def get_campus(
    campus_id: int,
    db: Session = Depends(get_db),
    current_user: Student | None = Depends(get_optional_student),
) -> CampusResponse:
    campus = db.get(Campus, campus_id)
    if campus is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המוסד האקדמי המבוקש לא נמצא",
        )
    if not campus.is_active and (
        current_user is None or current_user.role != UserRole.SUPER_ADMIN.value
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המוסד האקדמי המבוקש אינו פעיל",
        )
    return CampusResponse.model_validate(campus)


@router.post(
    "",
    response_model=CampusResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new white-label campus (super_admin only)",
)
def create_campus(
    payload: CampusCreate,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> CampusResponse:
    normalized_name = payload.name.strip()
    normalized_code = payload.code.strip().lower()

    if db.scalar(select(Campus).where(Campus.name == normalized_name)) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="כבר קיים מוסד אקדמי בשם הזה",
        )
    if db.scalar(select(Campus).where(Campus.code == normalized_code)) is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="כבר קיים מוסד אקדמי עם הקוד (Slug) הזה",
        )

    campus = Campus(
        name=normalized_name,
        code=normalized_code,
        primary_color=payload.primary_color,
        secondary_color=payload.secondary_color,
        banner_title=payload.banner_title.strip(),
        banner_subtitle=payload.banner_subtitle.strip(),
        banner_image_url=payload.banner_image_url.strip()
        if payload.banner_image_url and payload.banner_image_url.strip()
        else None,
        is_active=payload.is_active,
    )
    db.add(campus)
    db.flush()

    record_audit(
        db,
        actor=admin,
        action="campus.create",
        entity_type="campus",
        entity_id=campus.id,
        details={"name": campus.name, "code": campus.code},
    )
    db.commit()
    db.refresh(campus)
    return CampusResponse.model_validate(campus)


@router.patch(
    "/{campus_id}",
    response_model=CampusResponse,
    summary="Update campus branding, active status, or banner (strictly scoped by role)",
)
def update_campus(
    campus_id: int,
    payload: CampusUpdate,
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> CampusResponse:
    campus = db.get(Campus, campus_id)
    if campus is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המוסד האקדמי המבוקש לא נמצא",
        )

    is_super_admin = current_user.role == UserRole.SUPER_ADMIN.value
    if not is_super_admin and current_user.campus_id != campus.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="מנהל אגודה רשאי לערוך רק את הקמפוס המשויך אליו",
        )

    updates = payload.model_dump(exclude_unset=True)

    if not is_super_admin:
        disallowed = {
            "name",
            "code",
            "primary_color",
            "secondary_color",
            "is_active",
        } & set(updates.keys())
        if disallowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="פעולה זו מותרת למנהל מערכת בלבד",
            )

    if "name" in updates and updates["name"]:
        new_name = updates["name"].strip()
        dup = db.scalar(
            select(Campus).where(Campus.name == new_name, Campus.id != campus.id)
        )
        if dup is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="כבר קיים מוסד אקדמי בשם הזה",
            )
        campus.name = new_name

    if "code" in updates and updates["code"]:
        new_code = updates["code"].strip().lower()
        dup_code = db.scalar(
            select(Campus).where(Campus.code == new_code, Campus.id != campus.id)
        )
        if dup_code is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="כבר קיים מוסד אקדמי עם הקוד הזה",
            )
        campus.code = new_code

    for field in ("primary_color", "secondary_color", "banner_title", "banner_subtitle"):
        if field in updates and updates[field] is not None:
            setattr(campus, field, updates[field].strip())

    if "banner_image_url" in updates:
        val = updates["banner_image_url"]
        campus.banner_image_url = val.strip() if val and val.strip() else None

    action_name = "campus.update"
    if "is_active" in updates and updates["is_active"] is not None:
        campus.is_active = updates["is_active"]
        action_name = "campus.activate" if campus.is_active else "campus.suspend"

    db.add(campus)
    record_audit(
        db,
        actor=current_user,
        action=action_name,
        entity_type="campus",
        entity_id=campus.id,
        details={
            "campus_name": campus.name,
            "fields": sorted(updates.keys()),
            "is_active": campus.is_active,
        },
    )
    db.commit()
    db.refresh(campus)
    return CampusResponse.model_validate(campus)


@router.delete(
    "/{campus_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Safe delete a campus requiring exact name confirmation (super_admin only)",
)
def delete_campus(
    campus_id: int,
    confirm_name: str = Query(..., min_length=1, description="Must match exact campus name"),
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> None:
    campus = db.get(Campus, campus_id)
    if campus is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המוסד האקדמי המבוקש לא נמצא",
        )

    if confirm_name.strip() != campus.name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="שם האישור אינו תואם בדיוק לשם המוסד האקדמי",
        )

    # Detach assigned users and campus-scoped benefits cleanly before cascading delete
    linked_users = db.scalars(select(Student).where(Student.campus_id == campus.id)).all()
    for user in linked_users:
        user.campus_id = None
        db.add(user)

    linked_benefits = db.scalars(
        select(Benefit).where(Benefit.campus_id == campus.id)
    ).all()
    for benefit in linked_benefits:
        benefit.is_active = False
        benefit.campus_id = None
        db.add(benefit)

    campus_name = campus.name
    campus_code = campus.code
    db.delete(campus)

    record_audit(
        db,
        actor=admin,
        action="campus.delete",
        entity_type="campus",
        entity_id=campus_id,
        details={
            "name": campus_name,
            "code": campus_code,
            "detached_users": len(linked_users),
            "archived_benefits": len(linked_benefits),
        },
    )
    db.commit()
