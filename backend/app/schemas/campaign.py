from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field

from app.models.campaign import CampaignStatus


class CampaignResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    category: str
    location: str
    target_budget: int
    target_threshold: int
    status: CampaignStatus
    description: str | None = None
    created_at: datetime
    interested_count: int = 0
    progress_percentage: float = 0.0
    is_joined: bool = False


class CampaignListResponse(BaseModel):
    items: list[CampaignResponse]
    total: int


class CampaignCreateWithDemand(BaseModel):
    """Payload for a student submitting a new demand request that opens a campaign."""

    title: str = Field(..., min_length=3, max_length=200)
    category: str = Field(..., min_length=2, max_length=80)
    location: str = Field(
        default="המכללה האקדמית תל אביב-יפו",
        min_length=2,
        max_length=160,
    )
    target_budget: int = Field(..., gt=0, le=100000)
    target_threshold: int = Field(default=50, ge=5, le=5000)
    notes: str | None = Field(default=None, max_length=1000)


class CampaignAdminUpdate(BaseModel):
    """Payload for admin/union campaign moderation."""

    title: str | None = Field(default=None, min_length=3, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    location: str | None = Field(default=None, min_length=2, max_length=160)
    target_budget: int | None = Field(default=None, gt=0, le=100000)
    target_threshold: int | None = Field(default=None, ge=5, le=5000)
    status: CampaignStatus | None = None
    description: str | None = Field(default=None, max_length=1500)


class JoinCampaignRequest(BaseModel):
    """Optional overrides when a student joins an existing campaign (1-click defaults to campaign budget)."""

    max_budget: int | None = Field(default=None, gt=0, le=100000)
    notes: str | None = Field(default=None, max_length=1000)
