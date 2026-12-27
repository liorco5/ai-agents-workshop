from datetime import datetime, timezone
from enum import Enum
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.benefit import VoucherRedemption
    from app.models.campus import Campus
    from app.models.demand_request import DemandRequest


class UserRole(str, Enum):
    """3-tier RBAC roles for Student Power."""

    STUDENT = "student"
    UNION_MANAGER = "union_manager"
    SUPER_ADMIN = "super_admin"


class Student(Base):
    """Registered user account (student, union_manager, or super_admin)."""

    __tablename__ = "students"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    campus: Mapped[str] = mapped_column(
        String(150),
        nullable=False,
        default="המכללה האקדמית תל אביב-יפו",
    )
    campus_id: Mapped[int | None] = mapped_column(
        Integer,
        ForeignKey("campuses.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )
    role: Mapped[str] = mapped_column(
        String(32),
        nullable=False,
        default=UserRole.STUDENT.value,
        index=True,
    )
    is_verified: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True, index=True)
    token_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now(timezone.utc),
    )

    campus_obj: Mapped["Campus | None"] = relationship(back_populates="users")
    demand_requests: Mapped[list["DemandRequest"]] = relationship(
        back_populates="student",
        cascade="all, delete-orphan",
    )
    redemptions: Mapped[list["VoucherRedemption"]] = relationship(
        back_populates="user",
        foreign_keys="VoucherRedemption.user_id",
        cascade="all, delete-orphan",
    )


# Alias for clarity across RBAC and voucher services
User = Student
