from datetime import datetime, timezone
import hashlib
import hmac
import secrets
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.models.benefit import Benefit, VoucherRedemption, VoucherStatus
from app.models.student import Student, UserRole
from app.schemas.benefit import (
    VoucherRedemptionResponse,
    VoucherVerifyRequest,
    VoucherVerifyResponse,
)
from app.services.audit_service import record_audit

_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"
_DIGITS = "23456789"


def _as_utc(dt: datetime | None) -> datetime | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def generate_order_code(db: Session) -> str:
    """Generate a unique human-readable order code like SP-8492-XK."""
    for _ in range(25):
        nums = "".join(secrets.choice(_DIGITS) for _ in range(4))
        chars = "".join(secrets.choice(_LETTERS) for _ in range(2))
        code = f"SP-{nums}-{chars}"
        exists = db.scalar(
            select(VoucherRedemption.id).where(VoucherRedemption.order_code == code)
        )
        if exists is None:
            return code
    return f"SP-{secrets.token_hex(4).upper()}"


def generate_qr_token(order_code: str, user_id: int, benefit_id: int) -> str:
    """Generate a unique cryptographically signed QR token for POS verification."""
    settings = get_settings()
    nonce = uuid.uuid4().hex
    raw = f"{order_code}:{user_id}:{benefit_id}:{nonce}"
    sig = hmac.new(
        settings.secret_key.encode("utf-8"),
        raw.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:16]
    return f"SPV1.{order_code}.{nonce[:16]}.{sig}"


def _resolve_effective_status(redemption: VoucherRedemption) -> VoucherStatus:
    raw_status = VoucherStatus(redemption.status)
    if raw_status == VoucherStatus.ACTIVE and redemption.benefit is not None:
        expires_at = _as_utc(redemption.benefit.expires_at)
        if expires_at is not None and expires_at < datetime.now(timezone.utc):
            return VoucherStatus.EXPIRED
    return raw_status


def serialize_redemption(redemption: VoucherRedemption) -> VoucherRedemptionResponse:
    return VoucherRedemptionResponse(
        id=redemption.id,
        user_id=redemption.user_id,
        student_name=redemption.user.full_name if redemption.user else "",
        student_email=redemption.user.email if redemption.user else "",
        student_campus=redemption.user.campus if redemption.user else "",
        benefit_id=redemption.benefit_id,
        benefit_title=redemption.benefit.title if redemption.benefit else "",
        merchant_name=redemption.benefit.merchant_name if redemption.benefit else "",
        discount_label=redemption.benefit.discount_label if redemption.benefit else "",
        price=redemption.benefit.price if redemption.benefit else 0,
        original_price=redemption.benefit.original_price if redemption.benefit else 0,
        benefit_image_url=redemption.benefit.image_url if redemption.benefit else None,
        expires_at=redemption.benefit.expires_at if redemption.benefit else None,
        order_code=redemption.order_code,
        qr_token=redemption.qr_token,
        status=_resolve_effective_status(redemption),
        revoke_reason=redemption.revoke_reason,
        created_at=redemption.created_at,
        redeemed_at=redemption.redeemed_at,
        redeemed_by_id=redemption.redeemed_by_id,
    )


def claim_benefit(
    db: Session,
    user: Student,
    benefit_id: int,
) -> VoucherRedemptionResponse:
    """Issue a digital voucher enforcing campus scope, expiry, max_claims, and max_per_user."""
    benefit = db.get(Benefit, benefit_id)
    if benefit is None or not benefit.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ההטבה המבוקשת אינה זמינה או לא נמצאה",
        )

    if (
        user.role != UserRole.SUPER_ADMIN.value
        and benefit.campus_id is not None
        and benefit.campus_id != user.campus_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="הטבה זו זמינה לסטודנטים של קמפוס אחר בלבד",
        )

    expires_at = _as_utc(benefit.expires_at)
    if expires_at is not None and expires_at < datetime.now(timezone.utc):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="תוקף ההטבה פג ולא ניתן עוד לממש אותה",
        )

    # Enforce per-user claim limit (ignoring revoked vouchers)
    user_claims = int(
        db.scalar(
            select(func.count(VoucherRedemption.id)).where(
                VoucherRedemption.benefit_id == benefit.id,
                VoucherRedemption.user_id == user.id,
                VoucherRedemption.status != VoucherStatus.REVOKED.value,
            )
        )
        or 0
    )
    if user_claims >= max(benefit.max_per_user, 1):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"הגעת למגבלת ההזמנות להטבה זו ({benefit.max_per_user} לסטודנט)",
        )

    # Enforce total stock limit if configured
    if benefit.max_claims is not None:
        total_claims = int(
            db.scalar(
                select(func.count(VoucherRedemption.id)).where(
                    VoucherRedemption.benefit_id == benefit.id,
                    VoucherRedemption.status != VoucherStatus.REVOKED.value,
                )
            )
            or 0
        )
        if total_claims >= benefit.max_claims:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="אזל המלאי הזמין להטבה זו",
            )

    order_code = generate_order_code(db)
    qr_token = generate_qr_token(order_code, user.id, benefit.id)

    redemption = VoucherRedemption(
        user_id=user.id,
        benefit_id=benefit.id,
        order_code=order_code,
        qr_token=qr_token,
        status=VoucherStatus.ACTIVE.value,
    )
    db.add(redemption)
    db.commit()

    loaded = db.scalar(
        select(VoucherRedemption)
        .options(
            joinedload(VoucherRedemption.user),
            joinedload(VoucherRedemption.benefit),
        )
        .where(VoucherRedemption.id == redemption.id)
    )
    assert loaded is not None
    return serialize_redemption(loaded)


def list_user_redemptions(db: Session, user: Student) -> list[VoucherRedemptionResponse]:
    """Return all digital vouchers claimed by the authenticated student."""
    rows = (
        db.scalars(
            select(VoucherRedemption)
            .options(
                joinedload(VoucherRedemption.user),
                joinedload(VoucherRedemption.benefit),
            )
            .where(VoucherRedemption.user_id == user.id)
            .order_by(VoucherRedemption.created_at.desc(), VoucherRedemption.id.desc())
        )
        .unique()
        .all()
    )
    return [serialize_redemption(row) for row in rows]


def list_all_redemptions(
    db: Session,
    *,
    q: str | None = None,
    status_filter: VoucherStatus | None = None,
    campus_id: int | None = None,
) -> list[VoucherRedemptionResponse]:
    """Admin/Union oversight search across vouchers by order_code, student email, or merchant."""
    stmt = (
        select(VoucherRedemption)
        .join(VoucherRedemption.user)
        .join(VoucherRedemption.benefit)
        .options(
            joinedload(VoucherRedemption.user),
            joinedload(VoucherRedemption.benefit),
        )
        .order_by(VoucherRedemption.created_at.desc(), VoucherRedemption.id.desc())
    )

    if campus_id is not None:
        stmt = stmt.where(
            or_(
                Student.campus_id == campus_id,
                Benefit.campus_id == campus_id,
            )
        )
    if status_filter is not None:
        stmt = stmt.where(VoucherRedemption.status == status_filter.value)
    if q and q.strip():
        pattern = f"%{q.strip()}%"
        stmt = stmt.where(
            or_(
                VoucherRedemption.order_code.ilike(pattern),
                Student.email.ilike(pattern),
                Student.full_name.ilike(pattern),
                Benefit.merchant_name.ilike(pattern),
                Benefit.title.ilike(pattern),
            )
        )

    rows = db.scalars(stmt).unique().all()
    return [serialize_redemption(row) for row in rows]


def verify_and_redeem_voucher(
    db: Session,
    payload: VoucherVerifyRequest,
    *,
    actor: Student,
) -> VoucherVerifyResponse:
    """Validate an order_code or qr_token (campus-scoped for union_manager) and optionally redeem."""
    code = payload.order_code.strip().upper() if payload.order_code else None
    token = payload.qr_token.strip() if payload.qr_token else None

    if not code and not token:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="יש להזין קוד הזמנה (order_code) או אסימון QR (qr_token)",
        )

    stmt = select(VoucherRedemption).options(
        joinedload(VoucherRedemption.user),
        joinedload(VoucherRedemption.benefit),
    )
    if token:
        stmt = stmt.where(VoucherRedemption.qr_token == token)
    else:
        stmt = stmt.where(VoucherRedemption.order_code == code)

    redemption = db.scalar(stmt)
    if redemption is None:
        return VoucherVerifyResponse(
            valid=False,
            message="קוד השובר לא נמצא במערכת",
            redemption=None,
        )

    # Campus isolation check for union_manager
    if actor.role == UserRole.UNION_MANAGER.value:
        belongs_to_campus = (
            (redemption.user and redemption.user.campus_id == actor.campus_id)
            or (redemption.benefit and redemption.benefit.campus_id == actor.campus_id)
        )
        if not belongs_to_campus:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="אין הרשאה לאמת שובר השייך לקמפוס אחר",
            )

    effective_status = _resolve_effective_status(redemption)
    if effective_status == VoucherStatus.REDEEMED:
        return VoucherVerifyResponse(
            valid=False,
            message="שובר זה כבר מומש בעבר",
            redemption=serialize_redemption(redemption),
        )
    if effective_status == VoucherStatus.REVOKED:
        return VoucherVerifyResponse(
            valid=False,
            message=f"שובר זה בוטל ({redemption.revoke_reason or 'בוטל ע״י מנהל'})",
            redemption=serialize_redemption(redemption),
        )
    if effective_status == VoucherStatus.EXPIRED:
        if redemption.status != VoucherStatus.EXPIRED.value:
            redemption.status = VoucherStatus.EXPIRED.value
            db.add(redemption)
            db.commit()
        return VoucherVerifyResponse(
            valid=False,
            message="תוקף השובר פג",
            redemption=serialize_redemption(redemption),
        )

    if payload.mark_redeemed:
        redemption.status = VoucherStatus.REDEEMED.value
        redemption.redeemed_at = datetime.now(timezone.utc)
        redemption.redeemed_by_id = actor.id
        db.add(redemption)
        record_audit(
            db,
            actor=actor,
            action="voucher.redeem",
            entity_type="voucher_redemption",
            entity_id=redemption.id,
            details={
                "order_code": redemption.order_code,
                "benefit_id": redemption.benefit_id,
                "student_email": redemption.user.email if redemption.user else None,
            },
        )
        db.commit()
        db.refresh(redemption)
        message = "השובר אומת ומומש בהצלחה!"
    else:
        message = "השובר תקף וזמין למימוש"

    return VoucherVerifyResponse(
        valid=True,
        message=message,
        redemption=serialize_redemption(redemption),
    )


def revoke_voucher(
    db: Session,
    *,
    redemption_id: int,
    reason: str,
    actor: Student,
) -> VoucherRedemptionResponse:
    """Revoke an active voucher with reason and record in AuditLog (super_admin only)."""
    redemption = db.scalar(
        select(VoucherRedemption)
        .options(
            joinedload(VoucherRedemption.user),
            joinedload(VoucherRedemption.benefit),
        )
        .where(VoucherRedemption.id == redemption_id)
    )
    if redemption is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="השובר המבוקש לא נמצא",
        )
    if redemption.status == VoucherStatus.REDEEMED.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="לא ניתן לבטל שובר שכבר מומש",
        )

    redemption.status = VoucherStatus.REVOKED.value
    redemption.revoke_reason = reason.strip()
    db.add(redemption)
    record_audit(
        db,
        actor=actor,
        action="voucher.revoke",
        entity_type="voucher_redemption",
        entity_id=redemption.id,
        details={"order_code": redemption.order_code, "reason": redemption.revoke_reason},
    )
    db.commit()
    db.refresh(redemption)
    return serialize_redemption(redemption)
