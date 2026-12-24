from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.campaign import CampaignStatus
from app.models.student import Student
from app.routers.deps import get_current_student, get_optional_student
from app.schemas.campaign import (
    CampaignCreateWithDemand,
    CampaignListResponse,
    CampaignResponse,
    JoinCampaignRequest,
)
from app.services import campaign_service, demand_service

router = APIRouter(prefix="/campaigns", tags=["Campaigns"])


@router.get(
    "",
    response_model=CampaignListResponse,
    summary="List active demand campaigns with optional filters",
)
def list_campaigns(
    category: str | None = Query(default=None, description="Filter by Hebrew category name"),
    campaign_status: CampaignStatus | None = Query(
        default=None,
        alias="status",
        description="Filter by campaign lifecycle status",
    ),
    search: str | None = Query(default=None, description="Free-text search in title/location"),
    db: Session = Depends(get_db),
    current_student: Student | None = Depends(get_optional_student),
) -> CampaignListResponse:
    return campaign_service.list_campaigns(
        db,
        category=category,
        status_filter=campaign_status,
        search=search,
        current_student_id=current_student.id if current_student else None,
    )


@router.get(
    "/{campaign_id}",
    response_model=CampaignResponse,
    summary="Get details for a single campaign",
)
def get_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_student: Student | None = Depends(get_optional_student),
) -> CampaignResponse:
    return campaign_service.get_campaign_by_id(
        db,
        campaign_id,
        current_student_id=current_student.id if current_student else None,
    )


@router.post(
    "",
    response_model=CampaignResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new campaign from a student demand request",
)
def create_campaign(
    payload: CampaignCreateWithDemand,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> CampaignResponse:
    return demand_service.create_campaign_from_demand(db, current_student, payload)


@router.post(
    "/{campaign_id}/join",
    response_model=CampaignResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Express non-binding interest and join an existing campaign",
)
def join_campaign(
    campaign_id: int,
    payload: JoinCampaignRequest | None = None,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> CampaignResponse:
    return demand_service.join_campaign(db, current_student, campaign_id, payload)


@router.delete(
    "/{campaign_id}/join",
    response_model=CampaignResponse,
    summary="Withdraw non-binding expression of interest from a campaign",
)
def leave_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> CampaignResponse:
    return demand_service.leave_campaign(db, current_student, campaign_id)
