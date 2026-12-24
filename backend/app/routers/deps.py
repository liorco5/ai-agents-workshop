from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import decode_access_token
from app.models.student import Student
from app.services.auth_service import get_student_by_id

bearer_scheme = HTTPBearer(auto_error=False)


def _resolve_student_from_token(token: str, db: Session) -> Student | None:
    try:
        payload = decode_access_token(token)
        sub = payload.get("sub")
        if sub is None:
            return None
        student_id = int(sub)
    except (jwt.PyJWTError, ValueError, TypeError):
        return None
    return get_student_by_id(db, student_id)


def get_current_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Student:
    """Require a valid JWT bearer token and return the authenticated student."""
    if credentials is None or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="יש להתחבר לחשבון הסטודנט כדי לבצע פעולה זו",
            headers={"WWW-Authenticate": "Bearer"},
        )

    student = _resolve_student_from_token(credentials.credentials, db)
    if student is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="פג תוקף ההתחברות או שהאסימון אינו תקין. יש להתחבר מחדש.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return student


def get_optional_student(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> Student | None:
    """Return the authenticated student if a valid bearer token is provided, else None."""
    if credentials is None or not credentials.credentials:
        return None
    return _resolve_student_from_token(credentials.credentials, db)
