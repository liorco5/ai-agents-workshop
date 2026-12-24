from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field


class AnnouncementCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    body: str = Field(..., min_length=2, max_length=3000)
    tag: str = Field(default="עדכון אגודה", min_length=1, max_length=60)
    pinned: bool = False
    image_url: str | None = None
    campus_id: int | None = None


class AnnouncementUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    body: str | None = Field(default=None, min_length=2, max_length=3000)
    tag: str | None = Field(default=None, min_length=1, max_length=60)
    pinned: bool | None = None
    image_url: str | None = None


class AnnouncementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    campus_id: int
    author_id: int | None = None
    title: str
    body: str
    tag: str
    pinned: bool
    image_url: str | None = None
    created_at: datetime
    updated_at: datetime | None = None


class EventCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    description: str = Field(default="", max_length=2000)
    date_text: str = Field(..., min_length=2, max_length=120)
    location: str = Field(..., min_length=2, max_length=180)
    image_url: str | None = None
    campus_id: int | None = None


class EventUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, max_length=2000)
    date_text: str | None = Field(default=None, min_length=2, max_length=120)
    location: str | None = Field(default=None, min_length=2, max_length=180)
    image_url: str | None = None


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    campus_id: int
    title: str
    description: str = ""
    date_text: str
    location: str
    image_url: str | None = None
    created_at: datetime
