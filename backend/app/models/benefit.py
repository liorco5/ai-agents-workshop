from datetime import datetime, timezone
from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.campus import Campus
    from app.models.student import Student


class VoucherStatus(str, Enum):
    """Lifecycle states for a digital student benefit voucher."""

    ACTIVE = "active"
    REDEEMED = "redeemed"
    EXPIRED = "expired"


class Benefit(Base):
    """Claimable student benefit (global when campus_id is NULL, or campus-specific)."""

    __tablename__ = "benefits"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    merchant_name: Mapped[str] = mapped_column(String(140), nullable=False)
    discount_label: Mapped[str] = mapped_column(String(80), nullable=False)
    price: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    original_price: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    image_url: Mapped[str | None] = mapped_column(Text, nullable=True)
    campus_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("campuses.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    campus: Mapped["Campus | None"] = relationship(back_populates="benefits")
    redemptions: Mapped[list["VoucherRedemption"]] = relationship(
        back_populates="benefit",
        cascade="all, delete-orphan",
    )


class VoucherRedemption(Base):
    """Digital voucher/order issued to a student with scannable QR token for merchant POS."""

    __tablename__ = "voucher_redemptions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    benefit_id: Mapped[int] = mapped_column(
        Integer,
        ForeignKey("benefits.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    order_code: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    qr_token: Mapped[str] = mapped_column(String(128), unique=True, index=True, nullable=False)
    status: Mapped[str] = mapped_column(
        String(24),
        nullable=False,
        default=VoucherStatus.ACTIVE.value,
        index=True,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )
    redeemed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    user: Mapped["Student"] = relationship(back_populates="redemptions")
    benefit: Mapped["Benefit"] = relationship(back_populates="redemptions")
