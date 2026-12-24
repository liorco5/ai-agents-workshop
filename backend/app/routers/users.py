from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models import (
    Benefit,
    Campaign,
    Campus,
    DemandRequest,
    Student,
    VoucherRedemption,
    VoucherStatus,
)
from app.routers.deps import require_super_admin
from app.schemas.auth import (
    AdminOverviewResponse,
    StudentResponse,
    UserRoleUpdate,
)
from app.services.auth_service import serialize_student

users_router = APIRouter(prefix="/users", tags=["Users"])
admin_router = APIRouter(prefix="/admin", tags=["Admin"])


@users_router.get(
    "",
    response_model=list[StudentResponse],
    summary="List all registered users with roles and campus assignments (super_admin only)",
)
def list_users(
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> list[StudentResponse]:
    rows = (
        db.scalars(
            select(Student)
            .options(joinedload(Student.campus_obj))
            .order_by(Student.created_at.desc(), Student.id.desc())
        )
        .unique()
        .all()
    )
    # Exclude synthetic seed accounts from admin user management table clutter if desired?
    # Keep real accounts first, filter out synthetic studentN@mta.ac.il pool so admin UI is crisp & readable
    filtered = [
        u
        for u in rows
        if not (u.email.startswith("student") and u.email.endswith("@mta.ac.il") and u.full_name.startswith("סטודנט/ית #"))
    ]
    return [serialize_student(u, db) for u in filtered]


@users_router.patch(
    "/{user_id}/role",
    response_model=StudentResponse,
    summary="Assign a user's RBAC role and campus (super_admin only)",
)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> StudentResponse:
    user = db.scalar(
        select(Student)
        .options(joinedload(Student.campus_obj))
        .where(Student.id == user_id)
    )
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המשתמש המבוקש לא נמצא",
        )

    user.role = payload.role.value

    if payload.campus_id is not None:
        campus = db.get(Campus, payload.campus_id)
        if campus is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="הקמפוס המבוקש לא נמצא",
            )
        user.campus_id = campus.id
        user.campus = campus.name

    db.add(user)
    db.commit()
    db.refresh(user)
    return serialize_student(user, db)


@admin_router.get(
    "/overview",
    response_model=AdminOverviewResponse,
    summary="Platform KPI overview metrics (super_admin only)",
)
def get_admin_overview(
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> AdminOverviewResponse:
    return AdminOverviewResponse(
        total_users=int(db.scalar(select(func.count(Student.id))) or 0),
        total_campuses=int(db.scalar(select(func.count(Campus.id))) or 0),
        total_campaigns=int(db.scalar(select(func.count(Campaign.id))) or 0),
        total_demands=int(db.scalar(select(func.count(DemandRequest.id))) or 0),
        total_benefits=int(db.scalar(select(func.count(Benefit.id))) or 0),
        total_redemptions=int(db.scalar(select(func.count(VoucherRedemption.id))) or 0),
        redeemed_vouchers=int(
            db.scalar(
                select(func.count(VoucherRedemption.id)).where(
                    VoucherRedemption.status == VoucherStatus.REDEEMED.value
                )
            )
            or 0
        ),
    )
