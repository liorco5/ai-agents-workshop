from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class CampusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    code: str
    primary_color: str
    secondary_color: str
    banner_title: str
    banner_subtitle: str
    banner_image_url: str | None = None
    is_active: bool = True
    created_at: datetime


class CampusCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    code: str = Field(..., min_length=2, max_length=48, pattern=r"^[a-zA-Z0-9_-]+$")
    primary_color: str = Field(default="#6C3DFF", pattern=r"^#[0-9A-Fa-f]{6}$")
    secondary_color: str = Field(default="#A855F7", pattern=r"^#[0-9A-Fa-f]{6}$")
    banner_title: str = Field(
        default="ברוכים הבאים לקהילת הסטודנטים",
        min_length=2,
        max_length=200,
    )
    banner_subtitle: str = Field(
        default="כל ההטבות, הרכישות הקבוצתיות ועדכוני האגודה במקום אחד.",
        min_length=2,
        max_length=600,
    )
    banner_image_url: str | None = None
    is_active: bool = True


class CampusUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=150)
    code: str | None = Field(default=None, min_length=2, max_length=48, pattern=r"^[a-zA-Z0-9_-]+$")
    primary_color: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    secondary_color: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")
    banner_title: str | None = Field(default=None, min_length=2, max_length=200)
    banner_subtitle: str | None = Field(default=None, min_length=2, max_length=600)
    banner_image_url: str | None = None
    is_active: bool | None = None
