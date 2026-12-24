from datetime import datetime, timezone
from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.demand_request import DemandRequest


class CampaignStatus(str, Enum):
    """Lifecycle stages for a demand aggregation campaign (MVP 1)."""

    COLLECTING_DEMAND = "Collecting Demand"
    QUALIFIED = "Qualified"
    RESEARCHING = "Researching"


class Campaign(Base):
    """Aggregated student purchasing-power campaign."""

    __tablename__ = "campaigns"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    location: Mapped[str] = mapped_column(String(160), nullable=False)
    target_budget: Mapped[int] = mapped_column(Integer, nullable=False)
    target_threshold: Mapped[int] = mapped_column(Integer, nullable=False, default=50)
    status: Mapped[str] = mapped_column(
        String(40),
        nullable=False,
        default=CampaignStatus.COLLECTING_DEMAND.value,
        index=True,
    )
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    demand_requests: Mapped[list["DemandRequest"]] = relationship(
        back_populates="campaign",
        cascade="all, delete-orphan",
    )
