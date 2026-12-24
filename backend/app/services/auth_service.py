from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.security import create_access_token, hash_password, verify_password
from app.models.campus import Campus
from app.models.student import Student, UserRole
from app.schemas.auth import (
    AuthTokenResponse,
    ProfileUpdate,
    StudentLogin,
    StudentRegister,
    StudentResponse,
)
from app.schemas.campus import CampusResponse

ACADEMIC_EMAIL_SUFFIXES = (".ac.il", ".edu")
DEFAULT_CAMPUS_NAME = "המכללה האקדמית תל אביב-יפו"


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
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    token = create_access_token(
        subject=student.id,
        extra_claims={"email": student.email, "role": student.role},
    )
    return AuthTokenResponse(
        access_token=token,
        student=serialize_student(student, db),
    )


def authenticate_student(db: Session, payload: StudentLogin) -> AuthTokenResponse:
    """Authenticate an active user by email and password."""
    normalized_email = payload.email.strip().lower()
    student = db.scalar(
        select(Student)
        .options(joinedload(Student.campus_obj))
        .where(Student.email == normalized_email)
    )

    if student is None or not verify_password(payload.password, student.password_hash):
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
        extra_claims={"email": student.email, "role": student.role},
    )
    return AuthTokenResponse(
        access_token=token,
        student=serialize_student(student, db),
    )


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


def get_student_by_id(db: Session, student_id: int) -> Student | None:
    """Fetch a user by primary key."""
    return db.get(Student, student_id)
