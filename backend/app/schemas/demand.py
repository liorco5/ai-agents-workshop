from datetime import datetime
from pydantic import BaseModel, ConfigDict

from app.schemas.campaign import CampaignResponse


class DemandRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    student_id: int
    campaign_id: int
    max_budget: int
    notes: str | None = None
    created_at: datetime


class StudentDemandItem(BaseModel):
    """Combined demand request + live campaign status for the student's personal dashboard."""

    demand_id: int
    max_budget: int
    notes: str | None = None
    joined_at: datetime
    campaign: CampaignResponse


class StudentDashboardResponse(BaseModel):
    total_joined: int
    collecting_count: int
    qualified_count: int
    researching_count: int
    items: list[StudentDemandItem]
