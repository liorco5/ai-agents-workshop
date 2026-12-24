from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class AnnouncementCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    body: str = Field(..., min_length=2, max_length=2000)
    tag: str = Field(default="עדכון אגודה", min_length=1, max_length=60)
    pinned: bool = False
    image_url: str | None = Field(default=None, max_length=1000)
    campus_id: int | None = None


class AnnouncementUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    body: str | None = Field(default=None, min_length=2, max_length=2000)
    tag: str | None = Field(default=None, min_length=1, max_length=60)
    pinned: bool | None = None
    image_url: str | None = Field(default=None, max_length=1000)


class AnnouncementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    body: str
    tag: str
    pinned: bool
    image_url: str | None = None
    campus_id: int
    created_at: datetime


class EventCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    date_text: str = Field(..., min_length=2, max_length=120)
    location: str = Field(..., min_length=2, max_length=180)
    image_url: str | None = Field(default=None, max_length=1000)
    campus_id: int | None = None


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    date_text: str
    location: str
    image_url: str | None = None
    campus_id: int
    created_at: datetime
