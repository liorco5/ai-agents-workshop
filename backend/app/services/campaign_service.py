from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.core.events import DomainEvent, event_bus
from app.models.campaign import Campaign, CampaignStatus
from app.models.demand_request import DemandRequest
from app.schemas.campaign import CampaignListResponse, CampaignResponse


def build_campaign_response(
    campaign: Campaign,
    interested_count: int,
    is_joined: bool,
) -> CampaignResponse:
    """Assemble a CampaignResponse with computed progress percentage and join status."""
    threshold = max(campaign.target_threshold, 1)
    progress = min(round((interested_count / threshold) * 100.0, 1), 100.0)
    return CampaignResponse(
        id=campaign.id,
        title=campaign.title,
        category=campaign.category,
        location=campaign.location,
        target_budget=campaign.target_budget,
        target_threshold=campaign.target_threshold,
        status=CampaignStatus(campaign.status),
        description=campaign.description,
        created_at=campaign.created_at,
        interested_count=interested_count,
        progress_percentage=progress,
        is_joined=is_joined,
    )


def list_campaigns(
    db: Session,
    *,
    category: str | None = None,
    status_filter: CampaignStatus | None = None,
    search: str | None = None,
    current_student_id: int | None = None,
) -> CampaignListResponse:
    """Return active campaigns with live aggregated student interest counts."""
    counts_subq = (
        select(
            DemandRequest.campaign_id.label("campaign_id"),
            func.count(DemandRequest.id).label("interested_count"),
        )
        .group_by(DemandRequest.campaign_id)
        .subquery()
    )

    stmt = (
        select(
            Campaign,
            func.coalesce(counts_subq.c.interested_count, 0).label("interested_count"),
        )
        .outerjoin(counts_subq, Campaign.id == counts_subq.c.campaign_id)
        .order_by(Campaign.created_at.desc(), Campaign.id.desc())
    )

    if category:
        stmt = stmt.where(Campaign.category == category)
    if status_filter:
        stmt = stmt.where(Campaign.status == status_filter.value)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Campaign.title.ilike(pattern),
                Campaign.location.ilike(pattern),
                Campaign.category.ilike(pattern),
                Campaign.description.ilike(pattern),
            )
        )

    rows = db.execute(stmt).all()

    joined_campaign_ids: set[int] = set()
    if current_student_id is not None and rows:
        campaign_ids = [campaign.id for campaign, _ in rows]
        joined_campaign_ids = set(
            db.scalars(
                select(DemandRequest.campaign_id).where(
                    DemandRequest.student_id == current_student_id,
                    DemandRequest.campaign_id.in_(campaign_ids),
                )
            ).all()
        )

    items = [
        build_campaign_response(
            campaign=campaign,
            interested_count=int(interested_count),
            is_joined=campaign.id in joined_campaign_ids,
        )
        for campaign, interested_count in rows
    ]
    return CampaignListResponse(items=items, total=len(items))


def get_campaign_by_id(
    db: Session,
    campaign_id: int,
    *,
    current_student_id: int | None = None,
) -> CampaignResponse:
    """Fetch a single campaign with live interest count and student join status."""
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפיין המבוקש לא נמצא",
        )

    interested_count = int(
        db.scalar(
            select(func.count(DemandRequest.id)).where(
                DemandRequest.campaign_id == campaign_id
            )
        )
        or 0
    )

    is_joined = False
    if current_student_id is not None:
        is_joined = (
            db.scalar(
                select(DemandRequest.id).where(
                    DemandRequest.campaign_id == campaign_id,
                    DemandRequest.student_id == current_student_id,
                )
            )
            is not None
        )

    return build_campaign_response(
        campaign=campaign,
        interested_count=interested_count,
        is_joined=is_joined,
    )


def evaluate_campaign_qualification(
    db: Session,
    campaign: Campaign,
    *,
    actor_id: int | None = None,
) -> int:
    """Re-evaluate campaign threshold and promote Collecting Demand -> Qualified when met."""
    interested_count = int(
        db.scalar(
            select(func.count(DemandRequest.id)).where(
                DemandRequest.campaign_id == campaign.id
            )
        )
        or 0
    )

    if (
        campaign.status == CampaignStatus.COLLECTING_DEMAND.value
        and interested_count >= campaign.target_threshold
    ):
        campaign.status = CampaignStatus.QUALIFIED.value
        db.add(campaign)
        db.commit()
        db.refresh(campaign)

        event_bus.publish(
            DomainEvent(
                event_type="demand.qualified",
                actor_id=actor_id,
                payload={
                    "campaign_id": campaign.id,
                    "title": campaign.title,
                    "category": campaign.category,
                    "location": campaign.location,
                    "target_budget": campaign.target_budget,
                    "interested_count": interested_count,
                    "target_threshold": campaign.target_threshold,
                },
            )
        )
    elif (
        campaign.status == CampaignStatus.QUALIFIED.value
        and interested_count < campaign.target_threshold
    ):
        campaign.status = CampaignStatus.COLLECTING_DEMAND.value
        db.add(campaign)
        db.commit()
        db.refresh(campaign)

    return interested_count
