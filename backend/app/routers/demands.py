from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.student import Student
from app.routers.deps import get_current_student
from app.schemas.campaign import CampaignCreateWithDemand, CampaignResponse
from app.schemas.demand import StudentDashboardResponse
from app.services import demand_service

router = APIRouter(prefix="/demands", tags=["Demands"])


@router.get(
    "/me",
    response_model=StudentDashboardResponse,
    summary="Get the authenticated student's joined campaigns and summary stats",
)
def get_my_demands(
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> StudentDashboardResponse:
    return demand_service.get_student_dashboard(db, current_student)


@router.post(
    "",
    response_model=CampaignResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Submit a new demand request and open a corresponding campaign",
)
def submit_demand(
    payload: CampaignCreateWithDemand,
    db: Session = Depends(get_db),
    current_student: Student = Depends(get_current_student),
) -> CampaignResponse:
    return demand_service.create_campaign_from_demand(db, current_student, payload)
