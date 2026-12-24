from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.student import Student
from app.routers.deps import get_current_student
from app.schemas.auth import (
    AuthTokenResponse,
    LogoutResponse,
    ProfileUpdate,
    StudentLogin,
    StudentRegister,
    StudentResponse,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post(
    "/register",
    response_model=AuthTokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new student account",
)
def register(
    payload: StudentRegister,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    return auth_service.register_student(db, payload)


@router.post(
    "/login",
    response_model=AuthTokenResponse,
    summary="Log in with email and password",
)
def login(
    payload: StudentLogin,
    db: Session = Depends(get_db),
) -> AuthTokenResponse:
    return auth_service.authenticate_student(db, payload)


@router.post(
    "/logout",
    response_model=LogoutResponse,
    summary="Log out current session",
)
def logout(
    _current_student: Student = Depends(get_current_student),
) -> LogoutResponse:
    return LogoutResponse(message="התנתקת בהצלחה")


@router.get(
    "/me",
    response_model=StudentResponse,
    summary="Get the currently authenticated user's profile including role and campus theme",
)
def get_me(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> StudentResponse:
    return auth_service.serialize_student(current_student, db)


@router.patch(
    "/me",
    response_model=StudentResponse,
    summary="Update the authenticated user's own profile name",
)
def patch_me(
    payload: ProfileUpdate,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> StudentResponse:
    return auth_service.update_own_profile(db, current_student, payload)
