from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import create_access_token, hash_password, verify_password
from app.models.student import Student
from app.schemas.auth import AuthTokenResponse, StudentLogin, StudentRegister, StudentResponse

ACADEMIC_EMAIL_SUFFIXES = (".ac.il", ".edu")


def _is_academic_email(email: str) -> bool:
    normalized = email.strip().lower()
    return any(normalized.endswith(suffix) for suffix in ACADEMIC_EMAIL_SUFFIXES)


def register_student(db: Session, payload: StudentRegister) -> AuthTokenResponse:
    """Register a new student account and issue an initial JWT token."""
    normalized_email = payload.email.strip().lower()

    existing = db.scalar(select(Student).where(Student.email == normalized_email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="כבר קיים חשבון סטודנט עם כתובת האימייל הזו",
        )

    student = Student(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        campus=payload.campus.strip(),
        is_verified=_is_academic_email(normalized_email),
    )
    db.add(student)
    db.commit()
    db.refresh(student)

    token = create_access_token(subject=student.id, extra_claims={"email": student.email})
    return AuthTokenResponse(
        access_token=token,
        student=StudentResponse.model_validate(student),
    )


def authenticate_student(db: Session, payload: StudentLogin) -> AuthTokenResponse:
    """Authenticate an existing student by email and password."""
    normalized_email = payload.email.strip().lower()
    student = db.scalar(select(Student).where(Student.email == normalized_email))

    if student is None or not verify_password(payload.password, student.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="אימייל או סיסמה שגויים",
        )

    token = create_access_token(subject=student.id, extra_claims={"email": student.email})
    return AuthTokenResponse(
        access_token=token,
        student=StudentResponse.model_validate(student),
    )


def get_student_by_id(db: Session, student_id: int) -> Student | None:
    """Fetch a student by primary key."""
    return db.get(Student, student_id)
