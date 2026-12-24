from datetime import datetime, timezone
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.announcement import Announcement
    from app.models.benefit import Benefit
    from app.models.event import Event
    from app.models.student import Student


class Campus(Base):
    """Academic campus tenant supporting white-label branding, banner, and suspension lifecycle."""

    __tablename__ = "campuses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(150), unique=True, index=True, nullable=False)
    code: Mapped[str] = mapped_column(String(48), unique=True, index=True, nullable=False)
    primary_color: Mapped[str] = mapped_column(String(20), nullable=False, default="#6C3DFF")
    secondary_color: Mapped[str] = mapped_column(String(20), nullable=False, default="#A855F7")
    banner_title: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
        default="ברוכים הבאים לקהילת הסטודנטים",
    )
    banner_subtitle: Mapped[str] = mapped_column(
        Text,
        nullable=False,
        default="כל ההטבות, הרכישות הקבוצתיות ועדכוני האגודה במקום אחד.",
    )
    banner_image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    users: Mapped[list["Student"]] = relationship(back_populates="campus_obj")
    announcements: Mapped[list["Announcement"]] = relationship(
        back_populates="campus",
        cascade="all, delete-orphan",
    )
    events: Mapped[list["Event"]] = relationship(
        back_populates="campus",
        cascade="all, delete-orphan",
    )
    benefits: Mapped[list["Benefit"]] = relationship(back_populates="campus")
