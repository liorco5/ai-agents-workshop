import secrets
import string
from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session, joinedload

from app.core.security import (
    DUMMY_PASSWORD_HASH,
    create_access_token,
    hash_password,
    verify_password,
)
from app.models.campus import Campus
from app.models.student import Student, UserRole
from app.schemas.auth import (
    AuthTokenResponse,
    LogoutResponse,
    PasswordChangeRequest,
    PasswordResetResponse,
    ProfileUpdate,
    StudentLogin,
    StudentRegister,
    StudentResponse,
)
from app.schemas.campus import CampusResponse
from app.services.audit_service import record_audit

ACADEMIC_EMAIL_SUFFIXES = (".ac.il", ".edu")
DEFAULT_CAMPUS_NAME = "המכללה האקדמית תל אביב-יפו"
_TEMP_PASS_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789!@#$"


def _is_academic_email(email: str) -> bool:
    normalized = email.strip().lower()
    return any(normalized.endswith(suffix) for suffix in ACADEMIC_EMAIL_SUFFIXES)


def serialize_student(student: Student, db: Session | None = None) -> StudentResponse:
    """Serialize a Student/User ORM object including role, is_active, and linked Campus info."""
    campus_obj = student.campus_obj
    if campus_obj is None and db is not None:
        if student.campus_id is not None:
            campus_obj = db.get(Campus, student.campus_id)
        if campus_obj is None and student.campus:
            campus_obj = db.scalar(select(Campus).where(Campus.name == student.campus))

    return StudentResponse(
        id=student.id,
        full_name=student.full_name,
        email=student.email,
        campus=campus_obj.name if campus_obj else student.campus,
        campus_id=campus_obj.id if campus_obj else student.campus_id,
        role=UserRole(student.role)
        if student.role in {r.value for r in UserRole}
        else UserRole.STUDENT,
        is_verified=student.is_verified,
        is_active=student.is_active,
        created_at=student.created_at,
        campus_info=CampusResponse.model_validate(campus_obj) if campus_obj else None,
    )


def register_student(db: Session, payload: StudentRegister) -> AuthTokenResponse:
    """Register a new student account on an active Campus and issue an initial JWT token."""
    if not payload.accepted_terms:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="יש לאשר את תקנון השימוש ומדיניות הפרטיות כדי להשלים את ההרשמה",
        )

    normalized_email = payload.email.strip().lower()

    existing = db.scalar(select(Student).where(Student.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="כבר קיים חשבון סטודנט עם כתובת האימייל הזו",
        )

    campus_obj: Campus | None = None
    if payload.campus_id is not None:
        campus_obj = db.get(Campus, payload.campus_id)
        if campus_obj is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="המוסד האקדמי שנבחר לא נמצא",
            )
    elif payload.campus:
        campus_obj = db.scalar(
            select(Campus).where(Campus.name == payload.campus.strip())
        )

    if campus_obj is None and payload.campus is None:
        campus_obj = db.scalar(
            select(Campus)
            .where(Campus.is_active.is_(True))
            .order_by(Campus.id.asc())
        )

    if campus_obj is not None and not campus_obj.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="המוסד האקדמי שנבחר אינו פעיל להרשמה כרגע",
        )

    campus_name = (
        campus_obj.name
        if campus_obj is not None
        else (payload.campus.strip() if payload.campus else DEFAULT_CAMPUS_NAME)
    )

    student = Student(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        campus=campus_name,
        campus_id=campus_obj.id if campus_obj else None,
        role=UserRole.STUDENT.value,
        is_verified=_is_academic_email(normalized_email),
        is_active=True,
        token_version=1,
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    token = create_access_token(
        subject=student.id,
        token_version=student.token_version,
        extra_claims={"email": student.email, "role": student.role},
    )
    return AuthTokenResponse(
        access_token=token,
        student=serialize_student(student, db),
    )


def authenticate_student(db: Session, payload: StudentLogin) -> AuthTokenResponse:
    """Authenticate an active user with constant-time bcrypt verification to prevent enumeration."""
    normalized_email = payload.email.strip().lower()
    student = db.scalar(
        select(Student)
        .options(joinedload(Student.campus_obj))
        .where(Student.email == normalized_email)
    )

    # Always run bcrypt even when email doesn't exist to equalize response timing.
    password_ok = verify_password(
        payload.password,
        student.password_hash if student is not None else DUMMY_PASSWORD_HASH,
    )

    if student is None or not password_ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="אימייל או סיסמה שגויים",
        )

    if not student.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="החשבון שלך הושעה. לפרטים יש לפנות למנהל המערכת.",
        )

    if (
        student.role != UserRole.SUPER_ADMIN.value
        and student.campus_obj is not None
        and not student.campus_obj.is_active
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="המוסד האקדמי המשויך לחשבון מושעה זמנית.",
        )

    token = create_access_token(
        subject=student.id,
        token_version=student.token_version,
        extra_claims={"email": student.email, "role": student.role},
    )
    return AuthTokenResponse(
        access_token=token,
        student=serialize_student(student, db),
    )


def logout_student(db: Session, student: Student) -> LogoutResponse:
    """Revoke all active JWTs immediately by incrementing token_version."""
    student.token_version = int(student.token_version or 1) + 1
    db.add(student)
    db.commit()
    return LogoutResponse(message="התנתקת בהצלחה")


def update_own_profile(
    db: Session,
    student: Student,
    payload: ProfileUpdate,
) -> StudentResponse:
    """Update the authenticated user's own display name."""
    student.full_name = payload.full_name.strip()
    db.add(student)
    db.commit()
    db.refresh(student)
    return serialize_student(student, db)


def change_own_password(
    db: Session,
    student: Student,
    payload: PasswordChangeRequest,
) -> LogoutResponse:
    """Verify current password, update hash, and revoke all existing JWTs via token_version++."""
    if not verify_password(payload.current_password, student.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="הסיסמה הנוכחית שגויה",
        )
    if payload.new_password == payload.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="הסיסמה החדשה חייבת להיות שונה מהסיסמה הנוכחית",
        )

    student.password_hash = hash_password(payload.new_password)
    student.token_version = int(student.token_version or 1) + 1
    db.add(student)
    record_audit(
        db,
        actor=student,
        action="user.password_change",
        entity_type="user",
        entity_id=student.id,
        details={"email": student.email, "tokens_revoked": True},
    )
    db.commit()
    return LogoutResponse(message="הסיסמה עודכנה בהצלחה. יש להתחבר מחדש עם הסיסמה החדשה.")


def admin_reset_user_password(
    db: Session,
    *,
    admin: Student,
    target_user: Student,
) -> PasswordResetResponse:
    """Generate a one-time temporary password, revoke old tokens, and log to AuditLog (without logging the password)."""
    parts = [
        secrets.choice("ABCDEFGHJKLMNPQRSTUVWXYZ"),
        secrets.choice("abcdefghjkmnpqrstuvwxyz"),
        secrets.choice(string.digits),
        secrets.choice("!@#$"),
        *[secrets.choice(_TEMP_PASS_ALPHABET) for _ in range(8)],
    ]
    secrets.SystemRandom().shuffle(parts)
    temp_password = "".join(parts)

    target_user.password_hash = hash_password(temp_password)
    target_user.token_version = int(target_user.token_version or 1) + 1
    db.add(target_user)
    record_audit(
        db,
        actor=admin,
        action="user.password_reset",
        entity_type="user",
        entity_id=target_user.id,
        details={"target_email": target_user.email, "tokens_revoked": True},
    )
    db.commit()

    return PasswordResetResponse(
        user_id=target_user.id,
        email=target_user.email,
        temporary_password=temp_password,
        message="נוצרה סיסמה זמנית חד-פעמית בהצלחה. מומלץ שהמשתמש יחליף אותה מיד לאחר ההתחברות.",
    )


def purge_users_and_dependencies(db: Session, user_ids: list[int]) -> None:
    """Safely nullify/delete all dependent FK rows across all tables before deleting users.

    Guarantees clean transactional deletion on PostgreSQL even for legacy tables
    without ON DELETE CASCADE / SET NULL constraints.
    """
    if not user_ids:
        return

    from sqlalchemy import delete, update
    from app.models.agent import AgentProposal, AgentRun
    from app.models.announcement import Announcement
    from app.models.audit_log import AuditLog
    from app.models.benefit import VoucherRedemption
    from app.models.demand_request import DemandRequest
    from app.models.media import MediaAsset
    from app.models.site_config import SiteConfig

    # Nullify nullable actor/author/reviewer/uploader references
    db.execute(
        update(Announcement)
        .where(Announcement.author_id.in_(user_ids))
        .values(author_id=None)
    )
    db.execute(
        update(VoucherRedemption)
        .where(VoucherRedemption.redeemed_by_id.in_(user_ids))
        .values(redeemed_by_id=None)
    )
    db.execute(
        update(AuditLog)
        .where(AuditLog.actor_id.in_(user_ids))
        .values(actor_id=None)
    )
    db.execute(
        update(MediaAsset)
        .where(MediaAsset.uploaded_by_id.in_(user_ids))
        .values(uploaded_by_id=None)
    )
    db.execute(
        update(SiteConfig)
        .where(SiteConfig.updated_by_id.in_(user_ids))
        .values(updated_by_id=None)
    )
    db.execute(
        update(AgentRun)
        .where(AgentRun.triggered_by_id.in_(user_ids))
        .values(triggered_by_id=None)
    )
    db.execute(
        update(AgentProposal)
        .where(AgentProposal.reviewed_by_id.in_(user_ids))
        .values(reviewed_by_id=None)
    )

    # Delete user-owned rows
    db.execute(
        delete(DemandRequest).where(DemandRequest.student_id.in_(user_ids))
    )
    db.execute(
        delete(VoucherRedemption).where(VoucherRedemption.user_id.in_(user_ids))
    )

    # Finally delete the user rows themselves
    db.execute(delete(Student).where(Student.id.in_(user_ids)))
    db.flush()


def delete_own_account(
    db: Session,
    *,
    student: Student,
    current_password: str,
) -> LogoutResponse:
    """Israeli Privacy Law (Amendment 13): permanently delete the user's account after verifying password."""
    if not verify_password(current_password, student.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="הסיסמה הנוכחית שגויה",
        )

    if student.role == UserRole.SUPER_ADMIN.value:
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
                detail="לא ניתן למחוק את מנהל המערכת הפעיל היחיד במערכת",
            )

    user_id = student.id
    user_role = student.role
    purge_users_and_dependencies(db, [user_id])
    record_audit(
        db,
        actor=None,
        actor_email_override=f"deleted-user-{user_id}@privacy.local",
        action="user.self_delete",
        entity_type="user",
        entity_id=user_id,
        details={"role": user_role, "reason": "israeli_privacy_self_deletion"},
    )
    db.commit()
    return LogoutResponse(message="החשבון וכל הפרטים האישיים נמחקו בהצלחה")


def get_student_by_id(db: Session, student_id: int) -> Student | None:
    """Fetch a user by primary key."""
    return db.get(Student, student_id)
