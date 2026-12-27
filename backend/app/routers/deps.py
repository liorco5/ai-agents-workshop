from collections.abc import Callable

from fastapi import Depends, Header, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.campus import Campus
from app.models.student import Student, UserRole

bearer_scheme = HTTPBearer(auto_error=False)


def parse_campus_header(
    x_campus_id: str | None = Header(default=None, alias="X-Campus-Id"),
) -> int | None:
    """Safely parse optional X-Campus-Id header into an integer campus ID."""
    if x_campus_id is None or not x_campus_id.strip():
        return None
    try:
        val = int(x_campus_id.strip())
        if val <= 0:
            raise ValueError
        return val
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="מזהה קמפוס בכותרת הבקשה אינו תקין",
        ) from exc


def resolve_scoped_campus_id(
    db: Session,
    *,
    current_user: Student | None,
    requested_campus_id: int | None = None,
    header_campus_id: int | None = None,
    allow_none_for_admin: bool = False,
    allow_public_active_only: bool = False,
) -> int | None:
    """Centralized multi-campus scoping guard with airtight RBAC isolation.

    - super_admin: may inspect/manage ANY campus (active or suspended) via query param or X-Campus-Id.
      Returns 404 if the requested campus does not exist.
    - union_manager: strictly locked to current_user.campus_id; 403 on any cross-campus attempt.
    - student: strictly locked to current_user.campus_id; 403 on any cross-campus attempt.
    - unauthenticated (when allow_public_active_only=True): allows querying active campuses only.
    """
    effective_req = (
        requested_campus_id if requested_campus_id is not None else header_campus_id
    )

    if current_user is None:
        if not allow_public_active_only:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="יש להתחבר לחשבון כדי לבצע פעולה זו",
            )
        if effective_req is not None:
            campus = db.get(Campus, effective_req)
            if campus is None or not campus.is_active:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="המוסד האקדמי המבוקש לא נמצא או אינו פעיל",
                )
        return effective_req

    if current_user.role == UserRole.SUPER_ADMIN.value:
        if effective_req is not None:
            campus = db.get(Campus, effective_req)
            if campus is None:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="המוסד האקדמי המבוקש לא נמצא",
                )
            return campus.id
        if allow_none_for_admin:
            return None
        return current_user.campus_id

    # Strict isolation for union_manager and student
    if effective_req is not None and effective_req != current_user.campus_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="אין הרשאה לצפות או לערוך נתונים של קמפוס אחר",
        )
    return current_user.campus_id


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
