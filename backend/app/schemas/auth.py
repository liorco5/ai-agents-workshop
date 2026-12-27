from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models.student import UserRole
from app.schemas.campus import CampusResponse


class StudentRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    campus: str | None = Field(default=None, min_length=2, max_length=150)
    campus_id: int | None = None
    accepted_terms: bool = False


class StudentLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class ProfileUpdate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=6, max_length=128)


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
