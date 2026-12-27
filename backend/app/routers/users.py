from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.models import (
    AuditLog,
    Benefit,
    Campaign,
    Campus,
    DemandRequest,
    Student,
    UserRole,
    VoucherRedemption,
    VoucherStatus,
)
from app.routers.deps import get_current_student, require_super_admin
from app.schemas.auth import (
    AdminOverviewResponse,
    AuditLogPageResponse,
    AuditLogResponse,
    BulkDeleteUsersRequest,
    BulkDeleteUsersResponse,
    CampusStatsItem,
    LogoutResponse,
    PasswordResetResponse,
    ProfileUpdate,
    SelfDeleteAccountRequest,
    StudentResponse,
    UserDeleteResponse,
    UserRoleUpdate,
    UserStatusUpdate,
)
from app.services.audit_service import record_audit
from app.services.auth_service import (
    admin_reset_user_password,
    delete_own_account,
    purge_users_and_dependencies,
    serialize_student,
    update_own_profile,
)

users_router = APIRouter(prefix="/users", tags=["Users"])
admin_router = APIRouter(prefix="/admin", tags=["Admin"])


@users_router.patch(
    "/me",
    response_model=StudentResponse,
    summary="Update own profile display name (mass-assignment protected)",
)
def patch_own_user_profile(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: Student = Depends(get_current_student),
) -> StudentResponse:
    return update_own_profile(db, current_user, payload)


@users_router.delete(
    "/me",
    response_model=LogoutResponse,
    summary="Right to Account Deletion (Israeli Privacy Law) — permanently delete own account with password verification",
)
def delete_own_user_account(
    payload: SelfDeleteAccountRequest,
    db: Session = Depends(get_db),
    current_user: Student = Depends(get_current_student),
) -> LogoutResponse:
    return delete_own_account(
        db,
        student=current_user,
        current_password=payload.current_password,
    )


@users_router.get(
    "",
    response_model=list[StudentResponse],
    summary="Search & filter registered users (super_admin only)",
)
def list_users(
    q: str | None = Query(default=None),
    role: UserRole | None = Query(default=None),
    campus_id: int | None = Query(default=None),
    is_active: bool | None = Query(default=None),
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> list[StudentResponse]:
    stmt = (
        select(Student)
        .options(joinedload(Student.campus_obj))
        .order_by(Student.created_at.desc(), Student.id.desc())
    )
    if role is not None:
        stmt = stmt.where(Student.role == role.value)
    if campus_id is not None:
        stmt = stmt.where(Student.campus_id == campus_id)
    if is_active is not None:
        stmt = stmt.where(Student.is_active.is_(is_active))
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                Student.full_name.ilike(pattern),
                Student.email.ilike(pattern),
                Student.campus.ilike(pattern),
            )
        )

    rows = db.scalars(stmt).unique().all()
    return [serialize_student(u, db) for u in rows]


@users_router.patch(
    "/{user_id}/role",
    response_model=StudentResponse,
    summary="Assign a user's RBAC role and campus (super_admin only, revokes old tokens)",
)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdate,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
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

    if user.id == admin.id and payload.role != UserRole.SUPER_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="לא ניתן להוריד הרשאה לעצמך כמנהל מערכת",
        )

    old_role = user.role
    old_campus_id = user.campus_id
    user.role = payload.role.value

    if payload.campus_id is not None:
        campus = db.get(Campus, payload.campus_id)
        if campus is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="המוסד האקדמי המבוקש לא נמצא",
            )
        user.campus_id = campus.id
        user.campus = campus.name

    # Immediately invalidate existing JWTs when role or campus scope changes
    if user.role != old_role or user.campus_id != old_campus_id:
        user.token_version = int(user.token_version or 1) + 1

    db.add(user)
    record_audit(
        db,
        actor=admin,
        action="user.role_update",
        entity_type="user",
        entity_id=user.id,
        details={
            "target_email": user.email,
            "old_role": old_role,
            "new_role": user.role,
            "old_campus_id": old_campus_id,
            "new_campus_id": user.campus_id,
            "tokens_revoked": True,
        },
    )
    db.commit()
    db.refresh(user)
    return serialize_student(user, db)


@users_router.patch(
    "/{user_id}/status",
    response_model=StudentResponse,
    summary="Suspend or reactivate a user account (super_admin only, revokes tokens on suspend)",
)
def update_user_status(
    user_id: int,
    payload: UserStatusUpdate,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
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

    if user.id == admin.id and not payload.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="לא ניתן להשעות את החשבון האישי שלך",
        )

    user.is_active = payload.is_active
    if not payload.is_active:
        user.token_version = int(user.token_version or 1) + 1
    db.add(user)
    record_audit(
        db,
        actor=admin,
        action="user.activate" if user.is_active else "user.suspend",
        entity_type="user",
        entity_id=user.id,
        details={"target_email": user.email, "is_active": user.is_active},
    )
    db.commit()
    db.refresh(user)
    return serialize_student(user, db)


@users_router.delete(
    "/{user_id}",
    response_model=UserDeleteResponse,
    status_code=status.HTTP_200_OK,
    summary="Delete a user account cleanly with full FK cleanup (super_admin only, with self-deletion guard)",
)
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> UserDeleteResponse:
    user = db.get(Student, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המשתמש המבוקש לא נמצא",
        )
    if user.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="לא ניתן למחוק את החשבון האישי שלך",
        )

    if user.role == UserRole.SUPER_ADMIN.value and user.is_active:
        active_admins = int(
            db.scalar(
                select(func.count(Student.id)).where(
                    Student.role == UserRole.SUPER_ADMIN.value,
                    Student.is_active.is_(True),
                )
            )
            or 0
        )
        if active_admins <= 1:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="לא ניתן למחוק את מנהל המערכת הפעיל היחיד",
            )

    target_email = user.email
    purge_users_and_dependencies(db, [user_id])
    record_audit(
        db,
        actor=admin,
        action="user.delete",
        entity_type="user",
        entity_id=user_id,
        details={"target_email": target_email},
    )
    db.commit()
    return UserDeleteResponse(deleted=True, user_id=user_id)


@users_router.post(
    "/bulk-delete",
    response_model=BulkDeleteUsersResponse,
    status_code=status.HTTP_200_OK,
    summary="Bulk delete multiple users in a single transaction (super_admin only, skips self & last active super_admin)",
)
def bulk_delete_users(
    payload: BulkDeleteUsersRequest,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> BulkDeleteUsersResponse:
    # Preserve order while deduplicating
    requested_ids = list(dict.fromkeys(payload.user_ids))
    skipped_ids: list[int] = []
    candidate_ids: list[int] = []

    for uid in requested_ids:
        if uid == admin.id:
            skipped_ids.append(uid)
        else:
            candidate_ids.append(uid)

    if not candidate_ids:
        return BulkDeleteUsersResponse(
            deleted_ids=[],
            deleted_count=0,
            skipped_ids=skipped_ids,
        )

    existing_users = db.scalars(
        select(Student).where(Student.id.in_(candidate_ids))
    ).all()
    by_id = {u.id: u for u in existing_users}

    # Count active super admins to guarantee at least one always remains
    total_active_admins = int(
        db.scalar(
            select(func.count(Student.id)).where(
                Student.role == UserRole.SUPER_ADMIN.value,
                Student.is_active.is_(True),
            )
        )
        or 0
    )
    remaining_active_admins = total_active_admins

    to_delete_ids: list[int] = []
    deleted_emails: list[str] = []

    for uid in candidate_ids:
        u = by_id.get(uid)
        if u is None:
            skipped_ids.append(uid)
            continue
        if u.role == UserRole.SUPER_ADMIN.value and u.is_active:
            if remaining_active_admins <= 1:
                skipped_ids.append(uid)
                continue
            remaining_active_admins -= 1
        to_delete_ids.append(u.id)
        deleted_emails.append(u.email)

    if to_delete_ids:
        purge_users_and_dependencies(db, to_delete_ids)
        record_audit(
            db,
            actor=admin,
            action="user.bulk_delete",
            entity_type="user",
            entity_id=",".join(str(i) for i in to_delete_ids[:20]),
            details={
                "deleted_count": len(to_delete_ids),
                "deleted_ids": to_delete_ids,
                "deleted_emails": deleted_emails[:25],
                "skipped_ids": skipped_ids,
            },
        )
        db.commit()

    return BulkDeleteUsersResponse(
        deleted_ids=to_delete_ids,
        deleted_count=len(to_delete_ids),
        skipped_ids=skipped_ids,
    )


@users_router.post(
    "/{user_id}/reset-password",
    response_model=PasswordResetResponse,
    summary="Generate a one-time temporary password for a locked-out user (super_admin only, audited)",
)
def reset_user_password(
    user_id: int,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> PasswordResetResponse:
    user = db.get(Student, user_id)
    if user is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="המשתמש המבוקש לא נמצא",
        )
    if user.id == admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="להחלפת הסיסמה האישית שלך השתמש/י באזור הפרופיל",
        )
    return admin_reset_user_password(db, admin=admin, target_user=user)


@admin_router.get(
    "/overview",
    response_model=AdminOverviewResponse,
    summary="Platform KPI overview metrics + per-campus breakdown (super_admin only)",
)
def get_admin_overview(
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> AdminOverviewResponse:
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


@admin_router.get(
    "/audit-logs",
    response_model=AuditLogPageResponse,
    summary="Paginated, filterable AuditLog viewer (super_admin only)",
)
def list_audit_logs(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    action: str | None = Query(default=None),
    entity_type: str | None = Query(default=None),
    actor_email: str | None = Query(default=None),
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> AuditLogPageResponse:
    base_stmt = select(AuditLog)
    if action and action.strip():
        base_stmt = base_stmt.where(AuditLog.action.ilike(f"%{action.strip()}%"))
    if entity_type and entity_type.strip():
        base_stmt = base_stmt.where(AuditLog.entity_type == entity_type.strip())
    if actor_email and actor_email.strip():
        base_stmt = base_stmt.where(
            AuditLog.actor_email.ilike(f"%{actor_email.strip()}%")
        )

    total = int(
        db.scalar(select(func.count()).select_from(base_stmt.subquery())) or 0
    )
    items = db.scalars(
        base_stmt.order_by(AuditLog.created_at.desc(), AuditLog.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return AuditLogPageResponse(
        items=[AuditLogResponse.model_validate(item) for item in items],
        total=total,
        page=page,
        page_size=page_size,
    )
