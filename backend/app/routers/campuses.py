from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.campus import Campus
from app.models.student import Student, UserRole
from app.routers.deps import require_super_admin, require_union_or_admin
from app.schemas.campus import CampusCreate, CampusResponse, CampusUpdate

router = APIRouter(prefix="/campuses", tags=["Campuses"])


@router.get(
    "",
    response_model=list[CampusResponse],
    summary="List all campuses with white-label theme and banner metadata",
)
def list_campuses(db: Session = Depends(get_db)) -> list[CampusResponse]:
    campuses = db.scalars(select(Campus).order_by(Campus.id.asc())).all()
    return [CampusResponse.model_validate(c) for c in campuses]


@router.get(
    "/{campus_id}",
    response_model=CampusResponse,
    summary="Get a single campus by ID",
)
def get_campus(campus_id: int, db: Session = Depends(get_db)) -> CampusResponse:
    campus = db.get(Campus, campus_id)
    if campus is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפוס המבוקש לא נמצא",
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
    _admin: Student = Depends(require_super_admin),
) -> CampusResponse:
    existing = db.scalar(select(Campus).where(Campus.name == payload.name.strip()))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="כבר קיים קמפוס בשם הזה",
        )

    campus = Campus(
        name=payload.name.strip(),
        primary_color=payload.primary_color,
        secondary_color=payload.secondary_color,
        banner_title=payload.banner_title.strip(),
        banner_subtitle=payload.banner_subtitle.strip(),
        banner_image_url=payload.banner_image_url.strip()
        if payload.banner_image_url and payload.banner_image_url.strip()
        else None,
    )
    db.add(campus)
    db.commit()
    db.refresh(campus)
    return CampusResponse.model_validate(campus)


@router.patch(
    "/{campus_id}",
    response_model=CampusResponse,
    summary="Update campus branding or banner (super_admin: all fields; union_manager: own campus banner)",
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
            detail="הקמפוס המבוקש לא נמצא",
        )

    is_super_admin = current_user.role == UserRole.SUPER_ADMIN.value
    if not is_super_admin and current_user.campus_id != campus.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="מנהל אגודה רשאי לערוך רק את הקמפוס המשויך אליו",
        )

    updates = payload.model_dump(exclude_unset=True)

    # Union managers may only edit banner fields (title, subtitle, image_url)
    if not is_super_admin:
        disallowed = {"name", "primary_color", "secondary_color"} & set(updates.keys())
        if disallowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="עריכת שם קמפוס או צבעי מותג מותרת למנהל מערכת בלבד",
            )

    if "name" in updates and updates["name"]:
        new_name = updates["name"].strip()
        dup = db.scalar(
            select(Campus).where(Campus.name == new_name, Campus.id != campus.id)
        )
        if dup is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="כבר קיים קמפוס בשם הזה",
            )
        campus.name = new_name

    for field in ("primary_color", "secondary_color", "banner_title", "banner_subtitle"):
        if field in updates and updates[field] is not None:
            setattr(campus, field, updates[field].strip())

    if "banner_image_url" in updates:
        val = updates["banner_image_url"]
        campus.banner_image_url = val.strip() if val and val.strip() else None

    db.add(campus)
    db.commit()
    db.refresh(campus)
    return CampusResponse.model_validate(campus)
