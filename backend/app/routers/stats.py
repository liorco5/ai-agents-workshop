from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import (
    Announcement,
    Benefit,
    Campaign,
    Campus,
    DemandRequest,
    Event,
    Student,
    UserRole,
    VoucherRedemption,
    VoucherStatus,
)
from app.routers.deps import require_super_admin, require_union_or_admin
from app.schemas.auth import AdminOverviewResponse, CampusStatsItem

public_stats_router = APIRouter(prefix="/public", tags=["Stats"])
union_stats_router = APIRouter(prefix="/union", tags=["Stats"])
admin_stats_router = APIRouter(prefix="/admin", tags=["Stats"])


class PublicStatsResponse(BaseModel):
    active_campuses: int
    active_campaigns: int
    active_benefits: int
    registered_students: int
    total_demand_requests: int
    total_vouchers_claimed: int


class UnionStatsResponse(BaseModel):
    campus_id: int
    campus_name: str
    student_count: int
    announcements_count: int
    events_count: int
    local_benefits_count: int
    active_vouchers_count: int
    redeemed_vouchers_count: int
    total_vouchers_count: int


@public_stats_router.get(
    "/stats",
    response_model=PublicStatsResponse,
    summary="Real-time public platform statistics queried live from the database",
)
def get_public_stats(db: Session = Depends(get_db)) -> PublicStatsResponse:
    return PublicStatsResponse(
        active_campuses=int(
            db.scalar(
                select(func.count(Campus.id)).where(Campus.is_active.is_(True))
            )
            or 0
        ),
        active_campaigns=int(db.scalar(select(func.count(Campaign.id))) or 0),
        active_benefits=int(
            db.scalar(
                select(func.count(Benefit.id)).where(Benefit.is_active.is_(True))
            )
            or 0
        ),
        registered_students=int(
            db.scalar(
                select(func.count(Student.id)).where(
                    Student.role == UserRole.STUDENT.value,
                    Student.is_active.is_(True),
                )
            )
            or 0
        ),
        total_demand_requests=int(
            db.scalar(select(func.count(DemandRequest.id))) or 0
        ),
        total_vouchers_claimed=int(
            db.scalar(
                select(func.count(VoucherRedemption.id)).where(
                    VoucherRedemption.status != VoucherStatus.REVOKED.value
                )
            )
            or 0
        ),
    )


@union_stats_router.get(
    "/stats",
    response_model=UnionStatsResponse,
    summary="Live campus-scoped metrics for the authenticated union manager",
)
def get_union_stats(
    campus_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> UnionStatsResponse:
    is_super_admin = current_user.role == UserRole.SUPER_ADMIN.value
    if not is_super_admin:
        if current_user.campus_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="לא משויך מוסד אקדמי לחשבון מנהל האגודה",
            )
        if campus_id is not None and campus_id != current_user.campus_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="אין הרשאה לצפות בנתונים של קמפוס אחר",
            )
        target_campus_id = current_user.campus_id
    else:
        target_campus_id = campus_id or current_user.campus_id

    if target_campus_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="יש לציין מזהה קמפוס (campus_id)",
        )

    campus = db.get(Campus, target_campus_id)
    if campus is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המוסד האקדמי המבוקש לא נמצא",
        )

    student_count = int(
        db.scalar(
            select(func.count(Student.id)).where(
                Student.campus_id == campus.id,
                Student.role == UserRole.STUDENT.value,
                Student.is_active.is_(True),
            )
        )
        or 0
    )
    announcements_count = int(
        db.scalar(
            select(func.count(Announcement.id)).where(
                Announcement.campus_id == campus.id
            )
        )
        or 0
    )
    events_count = int(
        db.scalar(
            select(func.count(Event.id)).where(Event.campus_id == campus.id)
        )
        or 0
    )
    local_benefits_count = int(
        db.scalar(
            select(func.count(Benefit.id)).where(Benefit.campus_id == campus.id)
        )
        or 0
    )

    campus_vouchers_filter = or_(
        Student.campus_id == campus.id,
        Benefit.campus_id == campus.id,
    )
    total_vouchers = int(
        db.scalar(
            select(func.count(VoucherRedemption.id))
            .join(Student, VoucherRedemption.user_id == Student.id)
            .join(Benefit, VoucherRedemption.benefit_id == Benefit.id)
            .where(campus_vouchers_filter)
        )
        or 0
    )
    active_vouchers = int(
        db.scalar(
            select(func.count(VoucherRedemption.id))
            .join(Student, VoucherRedemption.user_id == Student.id)
            .join(Benefit, VoucherRedemption.benefit_id == Benefit.id)
            .where(
                campus_vouchers_filter,
                VoucherRedemption.status == VoucherStatus.ACTIVE.value,
            )
        )
        or 0
    )
    redeemed_vouchers = int(
        db.scalar(
            select(func.count(VoucherRedemption.id))
            .join(Student, VoucherRedemption.user_id == Student.id)
            .join(Benefit, VoucherRedemption.benefit_id == Benefit.id)
            .where(
                campus_vouchers_filter,
                VoucherRedemption.status == VoucherStatus.REDEEMED.value,
            )
        )
        or 0
    )

    return UnionStatsResponse(
        campus_id=campus.id,
        campus_name=campus.name,
        student_count=student_count,
        announcements_count=announcements_count,
        events_count=events_count,
        local_benefits_count=local_benefits_count,
        active_vouchers_count=active_vouchers,
        redeemed_vouchers_count=redeemed_vouchers,
        total_vouchers_count=total_vouchers,
    )


def build_admin_stats(db: Session) -> AdminOverviewResponse:
    """Compute real live platform KPIs and per-campus breakdown from PostgreSQL/SQLite."""
    campuses = db.scalars(select(Campus).order_by(Campus.id.asc())).all()

    student_counts = dict(
        db.execute(
            select(Student.campus_id, func.count(Student.id))
            .where(Student.campus_id.is_not(None))
            .group_by(Student.campus_id)
        ).all()
    )
    voucher_counts = dict(
        db.execute(
            select(Student.campus_id, func.count(VoucherRedemption.id))
            .join(VoucherRedemption, VoucherRedemption.user_id == Student.id)
            .where(Student.campus_id.is_not(None))
            .group_by(Student.campus_id)
        ).all()
    )
    redeemed_counts = dict(
        db.execute(
            select(Student.campus_id, func.count(VoucherRedemption.id))
            .join(VoucherRedemption, VoucherRedemption.user_id == Student.id)
            .where(
                Student.campus_id.is_not(None),
                VoucherRedemption.status == VoucherStatus.REDEEMED.value,
            )
            .group_by(Student.campus_id)
        ).all()
    )

    breakdown = [
        CampusStatsItem(
            campus_id=c.id,
            campus_name=c.name,
            code=c.code,
            primary_color=c.primary_color,
            is_active=c.is_active,
            student_count=int(student_counts.get(c.id, 0)),
            voucher_count=int(voucher_counts.get(c.id, 0)),
            redeemed_count=int(redeemed_counts.get(c.id, 0)),
        )
        for c in campuses
    ]

    return AdminOverviewResponse(
        total_users=int(db.scalar(select(func.count(Student.id))) or 0),
        active_users=int(
            db.scalar(select(func.count(Student.id)).where(Student.is_active.is_(True)))
            or 0
        ),
        total_campuses=len(campuses),
        active_campuses=sum(1 for c in campuses if c.is_active),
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
        revoked_vouchers=int(
            db.scalar(
                select(func.count(VoucherRedemption.id)).where(
                    VoucherRedemption.status == VoucherStatus.REVOKED.value
                )
            )
            or 0
        ),
        campus_breakdown=breakdown,
    )


@admin_stats_router.get(
    "/stats",
    response_model=AdminOverviewResponse,
    summary="Live system-wide KPIs and per-campus breakdown (super_admin only)",
)
def get_admin_stats(
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> AdminOverviewResponse:
    return build_admin_stats(db)
