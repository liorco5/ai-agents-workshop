from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.events import DomainEvent, event_bus
from app.models.campaign import Campaign, CampaignStatus
from app.models.demand_request import DemandRequest
from app.models.student import Student
from app.schemas.campaign import (
    CampaignCreateWithDemand,
    CampaignResponse,
    JoinCampaignRequest,
)
from app.schemas.demand import StudentDashboardResponse, StudentDemandItem
from app.services.campaign_service import (
    build_campaign_response,
    evaluate_campaign_qualification,
)


def create_campaign_from_demand(
    db: Session,
    student: Student,
    payload: CampaignCreateWithDemand,
) -> CampaignResponse:
    """Open a new demand campaign and register the creator's initial expression of interest."""
    cleaned_notes = payload.notes.strip() if payload.notes and payload.notes.strip() else None

    campaign = Campaign(
        title=payload.title.strip(),
        category=payload.category.strip(),
        location=payload.location.strip(),
        target_budget=payload.target_budget,
        target_threshold=payload.target_threshold,
        status=CampaignStatus.COLLECTING_DEMAND.value,
        description=cleaned_notes,
    )
    db.add(campaign)
    db.flush()

    demand = DemandRequest(
        student_id=student.id,
        campaign_id=campaign.id,
        max_budget=payload.target_budget,
        notes=cleaned_notes,
    )
    db.add(demand)
    db.commit()
    db.refresh(campaign)

    event_bus.publish(
        DomainEvent(
            event_type="campaign.opened",
            actor_id=student.id,
            payload={
                "campaign_id": campaign.id,
                "title": campaign.title,
                "category": campaign.category,
                "location": campaign.location,
                "target_budget": campaign.target_budget,
                "target_threshold": campaign.target_threshold,
            },
        )
    )
    event_bus.publish(
        DomainEvent(
            event_type="demand.created",
            actor_id=student.id,
            payload={
                "demand_id": demand.id,
                "campaign_id": campaign.id,
                "max_budget": demand.max_budget,
            },
        )
    )

    return build_campaign_response(
        campaign=campaign,
        interested_count=1,
        is_joined=True,
    )


def join_campaign(
    db: Session,
    student: Student,
    campaign_id: int,
    payload: JoinCampaignRequest | None = None,
) -> CampaignResponse:
    """Add a student's non-binding expression of interest to an existing campaign (no duplicates)."""
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפיין המבוקש לא נמצא",
        )

    existing = db.scalar(
        select(DemandRequest).where(
            DemandRequest.student_id == student.id,
            DemandRequest.campaign_id == campaign_id,
        )
    )
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="כבר הבעת עניין והצטרפת לקמפיין הזה",
        )

    max_budget = (
        payload.max_budget
        if payload is not None and payload.max_budget is not None
        else campaign.target_budget
    )
    notes = (
        payload.notes.strip()
        if payload is not None and payload.notes and payload.notes.strip()
        else None
    )

    demand = DemandRequest(
        student_id=student.id,
        campaign_id=campaign.id,
        max_budget=max_budget,
        notes=notes,
    )
    db.add(demand)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="כבר הבעת עניין והצטרפת לקמפיין הזה",
        ) from None

    db.refresh(demand)
    interested_count = evaluate_campaign_qualification(
        db, campaign, actor_id=student.id
    )

    event_bus.publish(
        DomainEvent(
            event_type="demand.created",
            actor_id=student.id,
            payload={
                "demand_id": demand.id,
                "campaign_id": campaign.id,
                "max_budget": demand.max_budget,
                "interested_count": interested_count,
            },
        )
    )

    return build_campaign_response(
        campaign=campaign,
        interested_count=interested_count,
        is_joined=True,
    )


def leave_campaign(
    db: Session,
    student: Student,
    campaign_id: int,
) -> CampaignResponse:
    """Allow a student to withdraw their non-binding expression of interest."""
    campaign = db.get(Campaign, campaign_id)
    if campaign is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפיין המבוקש לא נמצא",
        )

    demand = db.scalar(
        select(DemandRequest).where(
            DemandRequest.student_id == student.id,
            DemandRequest.campaign_id == campaign_id,
        )
    )
    if demand is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="אינך רשום/ה לקמפיין זה",
        )

    db.delete(demand)
    db.commit()

    interested_count = evaluate_campaign_qualification(
        db, campaign, actor_id=student.id
    )

    return build_campaign_response(
        campaign=campaign,
        interested_count=interested_count,
        is_joined=False,
    )


def get_student_dashboard(db: Session, student: Student) -> StudentDashboardResponse:
    """Return all campaigns joined by the student along with live progress and status summary."""
    demands = (
        db.scalars(
            select(DemandRequest)
            .options(joinedload(DemandRequest.campaign))
            .where(DemandRequest.student_id == student.id)
            .order_by(DemandRequest.created_at.desc(), DemandRequest.id.desc())
        )
        .unique()
        .all()
    )

    if not demands:
        return StudentDashboardResponse(
            total_joined=0,
            collecting_count=0,
            qualified_count=0,
            researching_count=0,
            items=[],
        )

    campaign_ids = [d.campaign_id for d in demands]
    counts_rows = db.execute(
        select(
            DemandRequest.campaign_id,
            func.count(DemandRequest.id),
        )
        .where(DemandRequest.campaign_id.in_(campaign_ids))
        .group_by(DemandRequest.campaign_id)
    ).all()
    counts_by_campaign = {cid: int(cnt) for cid, cnt in counts_rows}

    items: list[StudentDemandItem] = []
    collecting_count = 0
    qualified_count = 0
    researching_count = 0

    for demand in demands:
        campaign = demand.campaign
        status_enum = CampaignStatus(campaign.status)
        if status_enum == CampaignStatus.COLLECTING_DEMAND:
            collecting_count += 1
        elif status_enum == CampaignStatus.QUALIFIED:
            qualified_count += 1
        elif status_enum == CampaignStatus.RESEARCHING:
            researching_count += 1

        campaign_response = build_campaign_response(
            campaign=campaign,
            interested_count=counts_by_campaign.get(campaign.id, 0),
            is_joined=True,
        )
        items.append(
            StudentDemandItem(
                demand_id=demand.id,
                max_budget=demand.max_budget,
                notes=demand.notes,
                joined_at=demand.created_at,
                campaign=campaign_response,
            )
        )

    return StudentDashboardResponse(
        total_joined=len(items),
        collecting_count=collecting_count,
        qualified_count=qualified_count,
        researching_count=researching_count,
        items=items,
    )
