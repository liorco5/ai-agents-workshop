from collections.abc import Callable

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.student import Student, UserRole

bearer_scheme = HTTPBearer(auto_error=False)


def _resolve_student_from_token(token: str, db: Session) -> Student | None:
    try:
        payload = decode_access_token(token)
        sub = payload.get("sub")
        tv = payload.get("tv")
        if sub is None or tv is None:
            return None
        student_id = int(sub)
        token_version = int(tv)
    except (jwt.PyJWTError, ValueError, TypeError):
        return None

    user = (
        db.query(Student)
        .options(joinedload(Student.campus_obj))
        .filter(Student.id == student_id)
        .first()
    )
    if user is None or int(getattr(user, "token_version", 1)) != token_version:
        return None
    return user


def _enforce_active_account(user: Student) -> None:
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="החשבון שלך הושעה. לפרטים נוספים יש לפנות למנהל המערכת.",
        )
    if (
        user.role != UserRole.SUPER_ADMIN.value
        and user.campus_obj is not None
        and not user.campus_obj.is_active
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="המוסד האקדמי המשויך לחשבון מושעה זמנית. נסה שוב מאוחר יותר.",
        )


def get_current_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Student:
    """Require a valid JWT bearer token for an active user on an active campus."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="יש להתחבר לחשבון כדי לבצע פעולה זו",
            headers={"WWW-Authenticate": "Bearer"},
        )

    student = _resolve_student_from_token(credentials.credentials, db)
    if student is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="פג תוקף ההתחברות או שהאסימון אינו תקין. יש להתחבר מחדש.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    _enforce_active_account(student)
    return student


def get_optional_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Student | None:
    """Return the authenticated active user if a valid bearer token is provided, else None."""
    if credentials is None or not credentials.credentials:
        return None
    user = _resolve_student_from_token(credentials.credentials, db)
    if user is None or not user.is_active:
        return None
    if (
        user.role != UserRole.SUPER_ADMIN.value
        and user.campus_obj is not None
        and not user.campus_obj.is_active
    ):
        return None
    return user


def require_roles(*allowed_roles: UserRole) -> Callable[[Student], Student]:
    """Build a FastAPI dependency that enforces strict RBAC role membership."""
    allowed_values = {role.value for role in allowed_roles}

    def _checker(current_user: Student = Depends(get_current_student)) -> Student:
        if current_user.role not in allowed_values:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="אין לך הרשאה מתאימה לבצע פעולה זו",
            )
        return current_user

    return _checker


require_student = require_roles(UserRole.STUDENT)
require_union_manager = require_roles(UserRole.UNION_MANAGER)
require_union_or_admin = require_roles(UserRole.UNION_MANAGER, UserRole.SUPER_ADMIN)
require_super_admin = require_roles(UserRole.SUPER_ADMIN)
