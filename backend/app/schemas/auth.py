from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field


class StudentRegister(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=128)
    campus: str = Field(
        default="המכללה האקדמית תל אביב-יפו",
        min_length=2,
        max_length=150,
    )


class StudentLogin(BaseModel):
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)


class StudentResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    campus: str
    is_verified: bool
    created_at: datetime


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    student: StudentResponse


class LogoutResponse(BaseModel):
    message: str
