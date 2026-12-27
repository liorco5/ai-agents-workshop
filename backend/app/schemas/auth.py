from datetime import datetime
import re
from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.student import UserRole
from app.schemas.campus import CampusResponse


def _validate_strong_password(value: str) -> str:
    if len(value) < 8:
        raise ValueError("הסיסמה חייבת להכיל לפחות 8 תווים")
    if not re.search(r"[A-Za-zא-ת]", value) or not re.search(r"\d", value):
        raise ValueError("הסיסמה חייבת להכיל לפחות אות אחת וספרה אחת")
    return value


class StudentRegister(BaseModel):
    model_config = ConfigDict(extra="ignore")

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    campus: str | None = Field(default=None, min_length=2, max_length=150)
    campus_id: int | None = None
    accepted_terms: bool = False

    @field_validator("password")
    @classmethod
    def _check_password(cls, value: str) -> str:
        return _validate_strong_password(value)


class StudentLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    full_name: str = Field(..., min_length=2, max_length=120)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def _check_new_password(cls, value: str) -> str:
        return _validate_strong_password(value)


class SelfDeleteAccountRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)


class PasswordResetResponse(BaseModel):
    user_id: int
    email: EmailStr
    temporary_password: str
    message: str


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    campus: str
    campus_id: int | None = None
    role: UserRole = UserRole.STUDENT
    is_verified: bool
    is_active: bool = True
    created_at: datetime
    campus_info: CampusResponse | None = None


class UserRoleUpdate(BaseModel):
    role: UserRole
    campus_id: int | None = None


class UserStatusUpdate(BaseModel):
    is_active: bool


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    student: StudentResponse


class LogoutResponse(BaseModel):
    message: str


class UserDeleteResponse(BaseModel):
    deleted: bool = True
    user_id: int


class BulkDeleteUsersRequest(BaseModel):
    user_ids: list[int] = Field(..., min_length=1, max_length=100)


class BulkDeleteUsersResponse(BaseModel):
    deleted_ids: list[int]
    deleted_count: int
    skipped_ids: list[int]


class CampusStatsItem(BaseModel):
    campus_id: int
    campus_name: str
    code: str
    primary_color: str
    is_active: bool
    student_count: int
    voucher_count: int
    redeemed_count: int


class AdminOverviewResponse(BaseModel):
    total_users: int
    active_users: int
    total_campuses: int
    active_campuses: int
    total_campaigns: int
    total_demands: int
    total_benefits: int
    total_redemptions: int
    redeemed_vouchers: int
    revoked_vouchers: int
    campus_breakdown: list[CampusStatsItem] = []


class AuditLogResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    actor_id: int | None = None
    actor_email: str
    action: str
    entity_type: str
    entity_id: str | None = None
    details: str
    created_at: datetime


class AuditLogPageResponse(BaseModel):
    items: list[AuditLogResponse]
    total: int
    page: int
    page_size: int
