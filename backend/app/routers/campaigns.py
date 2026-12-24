from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.campaign import Campaign, CampaignStatus
from app.models.student import Student
from app.routers.deps import (
    get_current_student,
    get_optional_student,
    require_super_admin,
)
from app.schemas.campaign import (
    CampaignAdminUpdate,
    CampaignCreateWithDemand,
    CampaignListResponse,
    CampaignResponse,
    JoinCampaignRequest,
)
from app.services import campaign_service, demand_service
from app.services.audit_service import record_audit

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


@router.patch(
    "/{campaign_id}",
    response_model=CampaignResponse,
    summary="Update campaign metadata or status (super_admin only)",
)
def admin_update_campaign(
    campaign_id: int,
    payload: CampaignAdminUpdate,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> CampaignResponse:
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפיין המבוקש לא נמצא",
        )

    updates = payload.model_dump(exclude_unset=True)
    for field in ("title", "category", "location"):
        if field in updates and updates[field] is not None:
            setattr(campaign, field, updates[field].strip())
    for field in ("target_budget", "target_threshold"):
        if field in updates and updates[field] is not None:
            setattr(campaign, field, updates[field])
    if "status" in updates and updates["status"] is not None:
        campaign.status = updates["status"].value
    if "description" in updates:
        val = updates["description"]
        campaign.description = val.strip() if val and val.strip() else None

    db.add(campaign)
    record_audit(
        db,
        actor=admin,
        action="campaign.update",
        entity_type="campaign",
        entity_id=campaign.id,
        details={"title": campaign.title, "fields": sorted(updates.keys())},
    )
    db.commit()
    return campaign_service.get_campaign_by_id(db, campaign.id)


@router.delete(
    "/{campaign_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a campaign (super_admin only)",
)
def admin_delete_campaign(
    campaign_id: int,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> None:
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפיין המבוקש לא נמצא",
        )

    title = campaign.title
    db.delete(campaign)
    record_audit(
        db,
        actor=admin,
        action="campaign.delete",
        entity_type="campaign",
        entity_id=campaign_id,
        details={"title": title},
    )
    db.commit()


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
