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


class StudentLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    campus: str
    campus_id: int | None = None
    role: UserRole = UserRole.STUDENT
    is_verified: bool
    created_at: datetime
    campus_info: CampusResponse | None = None


class UserRoleUpdate(BaseModel):
    role: UserRole
    campus_id: int | None = None


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    student: StudentResponse


class LogoutResponse(BaseModel):
    message: str


class AdminOverviewResponse(BaseModel):
    total_users: int
    total_campuses: int
    total_campaigns: int
    total_demands: int
    total_benefits: int
    total_redemptions: int
    redeemed_vouchers: int
