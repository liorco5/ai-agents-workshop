from datetime import datetime, timezone
import hashlib
import hmac
import secrets
import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.models.benefit import Benefit, VoucherRedemption, VoucherStatus
from app.models.student import Student
from app.schemas.benefit import (
    VoucherRedemptionResponse,
    VoucherVerifyRequest,
    VoucherVerifyResponse,
)

# Unambiguous uppercase alphanumeric set (no 0/O/1/I)
_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"
_DIGITS = "23456789"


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
    """Generate a unique HMAC-signed QR token designed for future merchant POS verification."""
    settings = get_settings()
    nonce = uuid.uuid4().hex[:16]
    raw = f"{order_code}:{user_id}:{benefit_id}:{nonce}"
    sig = hmac.new(
        settings.secret_key.encode("utf-8"),
        raw.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()[:16]
    return f"SPV1.{order_code}.{nonce}.{sig}"


def serialize_redemption(redemption: VoucherRedemption) -> VoucherRedemptionResponse:
    return VoucherRedemptionResponse(
        id=redemption.id,
        user_id=redemption.user_id,
        student_name=redemption.user.full_name if redemption.user else "",
        student_campus=redemption.user.campus if redemption.user else "",
        benefit_id=redemption.benefit_id,
        benefit_title=redemption.benefit.title if redemption.benefit else "",
        merchant_name=redemption.benefit.merchant_name if redemption.benefit else "",
        discount_label=redemption.benefit.discount_label if redemption.benefit else "",
        price=redemption.benefit.price if redemption.benefit else 0,
        original_price=redemption.benefit.original_price if redemption.benefit else 0,
        benefit_image_url=redemption.benefit.image_url if redemption.benefit else None,
        order_code=redemption.order_code,
        qr_token=redemption.qr_token,
        status=VoucherStatus(redemption.status),
        created_at=redemption.created_at,
        redeemed_at=redemption.redeemed_at,
    )


def claim_benefit(
    db: Session,
    user: Student,
    benefit_id: int,
) -> VoucherRedemptionResponse:
    """Issue a new digital benefit voucher with unique order_code and signed qr_token."""
    benefit = db.get(Benefit, benefit_id)
    if benefit is None or not benefit.is_active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ההטבה המבוקשת אינה זמינה או לא נמצאה",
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
    """Return all digital vouchers claimed by the authenticated user."""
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


def verify_and_redeem_voucher(
    db: Session,
    payload: VoucherVerifyRequest,
) -> VoucherVerifyResponse:
    """Validate an order_code or qr_token for merchant POS and optionally mark redeemed."""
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

    if redemption.status == VoucherStatus.REDEEMED.value:
        return VoucherVerifyResponse(
            valid=False,
            message="שובר זה כבר מומש בעבר",
            redemption=serialize_redemption(redemption),
        )

    if redemption.status == VoucherStatus.EXPIRED.value:
        return VoucherVerifyResponse(
            valid=False,
            message="תוקף השובר פג",
            redemption=serialize_redemption(redemption),
        )

    if payload.mark_redeemed:
        redemption.status = VoucherStatus.REDEEMED.value
        redemption.redeemed_at = datetime.now(timezone.utc)
        db.add(redemption)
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
