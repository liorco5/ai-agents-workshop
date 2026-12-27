from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.models.benefit import Benefit, VoucherRedemption, VoucherStatus
from app.models.campus import Campus
from app.models.student import Student, UserRole
from app.routers.deps import (
    get_current_student,
    get_optional_student,
    parse_campus_header,
    require_super_admin,
    require_union_or_admin,
    resolve_scoped_campus_id,
)
from app.schemas.benefit import (
    BenefitCreate,
    BenefitResponse,
    BenefitUpdate,
    VoucherRedemptionResponse,
    VoucherRevokeRequest,
    VoucherVerifyRequest,
    VoucherVerifyResponse,
)
from app.services import voucher_service
from app.services.audit_service import record_audit

benefits_router = APIRouter(prefix="/benefits", tags=["Benefits"])
redemptions_router = APIRouter(prefix="/redemptions", tags=["Redemptions"])


def _serialize_benefit(benefit: Benefit, claimed_count: int = 0) -> BenefitResponse:
    return BenefitResponse(
        id=benefit.id,
        title=benefit.title,
        merchant_name=benefit.merchant_name,
        category=benefit.category,
        discount_label=benefit.discount_label,
        price=benefit.price,
        original_price=benefit.original_price,
        description=benefit.description,
        image_url=benefit.image_url,
        campus_id=benefit.campus_id,
        campus_name=benefit.campus.name if benefit.campus else None,
        max_claims=benefit.max_claims,
        max_per_user=benefit.max_per_user,
        claimed_count=claimed_count,
        expires_at=benefit.expires_at,
        is_active=benefit.is_active,
        created_at=benefit.created_at,
    )


@benefits_router.get(
    "",
    response_model=list[BenefitResponse],
    summary="List student benefits with live claimed counts",
)
def list_benefits(
    campus_id: int | None = Query(default=None),
    include_inactive: bool = Query(default=False),
    header_campus_id: int | None = Depends(parse_campus_header),
    db: Session = Depends(get_db),
    current_user: Student | None = Depends(get_optional_student),
) -> list[BenefitResponse]:
    scoped_campus_id = resolve_scoped_campus_id(
        db,
        current_user=current_user,
        requested_campus_id=campus_id,
        header_campus_id=header_campus_id,
        allow_none_for_admin=True,
        allow_public_active_only=True,
    )
    stmt = (
        select(Benefit)
        .options(joinedload(Benefit.campus))
        .order_by(Benefit.created_at.desc(), Benefit.id.desc())
    )
    can_see_all_inactive = (
        include_inactive
        and current_user is not None
        and current_user.role == UserRole.SUPER_ADMIN.value
    )
    can_see_own_campus_inactive = (
        include_inactive
        and current_user is not None
        and current_user.role == UserRole.UNION_MANAGER.value
        and current_user.campus_id is not None
    )
    if can_see_all_inactive:
        pass
    elif can_see_own_campus_inactive:
        stmt = stmt.where(
            or_(
                Benefit.is_active.is_(True),
                Benefit.campus_id == current_user.campus_id,
            )
        )
    else:
        stmt = stmt.where(Benefit.is_active.is_(True))

    if scoped_campus_id is not None:
        stmt = stmt.where(
            or_(Benefit.campus_id.is_(None), Benefit.campus_id == scoped_campus_id)
        )

    rows = db.scalars(stmt).unique().all()
    if not rows:
        return []

    benefit_ids = [b.id for b in rows]
    counts_rows = db.execute(
        select(VoucherRedemption.benefit_id, func.count(VoucherRedemption.id))
        .where(
            VoucherRedemption.benefit_id.in_(benefit_ids),
            VoucherRedemption.status != VoucherStatus.REVOKED.value,
        )
        .group_by(VoucherRedemption.benefit_id)
    ).all()
    counts_map = {bid: int(cnt) for bid, cnt in counts_rows}

    return [_serialize_benefit(row, counts_map.get(row.id, 0)) for row in rows]


@benefits_router.post(
    "",
    response_model=BenefitResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new benefit (union_manager: own campus; super_admin: global or targeted campus)",
)
def create_benefit(
    payload: BenefitCreate,
    campus_id: int | None = Query(default=None),
    header_campus_id: int | None = Depends(parse_campus_header),
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> BenefitResponse:
    is_super_admin = current_user.role == UserRole.SUPER_ADMIN.value
    effective_requested = payload.campus_id if payload.campus_id is not None else campus_id

    if is_super_admin:
        target_campus_id = resolve_scoped_campus_id(
            db,
            current_user=current_user,
            requested_campus_id=effective_requested,
            header_campus_id=header_campus_id,
            allow_none_for_admin=True,
        )
    else:
        if current_user.campus_id is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="יש לשייך קמפוס למנהל האגודה לפני יצירת הטבה",
            )
        target_campus_id = resolve_scoped_campus_id(
            db,
            current_user=current_user,
            requested_campus_id=effective_requested,
            header_campus_id=header_campus_id,
            allow_none_for_admin=False,
        )

    if target_campus_id is not None and db.get(Campus, target_campus_id) is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הקמפוס המבוקש לא נמצא",
        )

    benefit = Benefit(
        title=payload.title.strip(),
        merchant_name=payload.merchant_name.strip(),
        category=payload.category.strip(),
        discount_label=payload.discount_label.strip(),
        price=payload.price,
        original_price=payload.original_price,
        description=payload.description.strip(),
        image_url=payload.image_url.strip()
        if payload.image_url and payload.image_url.strip()
        else None,
        campus_id=target_campus_id,
        max_claims=payload.max_claims,
        max_per_user=payload.max_per_user,
        expires_at=payload.expires_at,
        is_active=payload.is_active,
    )
    db.add(benefit)
    db.flush()

    record_audit(
        db,
        actor=current_user,
        action="benefit.create",
        entity_type="benefit",
        entity_id=benefit.id,
        details={
            "title": benefit.title,
            "merchant": benefit.merchant_name,
            "campus_id": benefit.campus_id,
        },
    )
    db.commit()

    loaded = db.scalar(
        select(Benefit)
        .options(joinedload(Benefit.campus))
        .where(Benefit.id == benefit.id)
    )
    assert loaded is not None
    return _serialize_benefit(loaded, 0)


@benefits_router.patch(
    "/{benefit_id}",
    response_model=BenefitResponse,
    summary="Update or pause/resume a benefit",
)
def update_benefit(
    benefit_id: int,
    payload: BenefitUpdate,
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> BenefitResponse:
    benefit = db.scalar(
        select(Benefit)
        .options(joinedload(Benefit.campus))
        .where(Benefit.id == benefit_id)
    )
    if benefit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ההטבה המבוקשת לא נמצאה",
        )

    is_super_admin = current_user.role == UserRole.SUPER_ADMIN.value
    if not is_super_admin and benefit.campus_id != current_user.campus_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="אין הרשאה לערוך הטבה שאינה שייכת לקמפוס שלך",
        )

    updates = payload.model_dump(exclude_unset=True)
    for field in ("title", "merchant_name", "category", "discount_label", "description"):
        if field in updates and updates[field] is not None:
            setattr(benefit, field, updates[field].strip())
    for field in ("price", "original_price", "max_per_user", "is_active"):
        if field in updates and updates[field] is not None:
            setattr(benefit, field, updates[field])
    for field in ("max_claims", "expires_at"):
        if field in updates:
            setattr(benefit, field, updates[field])
    if "image_url" in updates:
        val = updates["image_url"]
        benefit.image_url = val.strip() if val and val.strip() else None
    if "campus_id" in updates and is_super_admin:
        benefit.campus_id = updates["campus_id"]

    db.add(benefit)
    record_audit(
        db,
        actor=current_user,
        action="benefit.update",
        entity_type="benefit",
        entity_id=benefit.id,
        details={"title": benefit.title, "fields": sorted(updates.keys())},
    )
    db.commit()
    db.refresh(benefit)

    claimed = int(
        db.scalar(
            select(func.count(VoucherRedemption.id)).where(
                VoucherRedemption.benefit_id == benefit.id,
                VoucherRedemption.status != VoucherStatus.REVOKED.value,
            )
        )
        or 0
    )
    return _serialize_benefit(benefit, claimed)


@benefits_router.delete(
    "/{benefit_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a benefit",
)
def delete_benefit(
    benefit_id: int,
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> None:
    benefit = db.get(Benefit, benefit_id)
    if benefit is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="ההטבה המבוקשת לא נמצאה",
        )

    if (
        current_user.role != UserRole.SUPER_ADMIN.value
        and benefit.campus_id != current_user.campus_id
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="אין הרשאה למחוק הטבה שאינה שייכת לקמפוס שלך",
        )

    title = benefit.title
    db.delete(benefit)
    record_audit(
        db,
        actor=current_user,
        action="benefit.delete",
        entity_type="benefit",
        entity_id=benefit_id,
        details={"title": title},
    )
    db.commit()


@benefits_router.post(
    "/{benefit_id}/claim",
    response_model=VoucherRedemptionResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Claim a student benefit and generate a digital voucher with QR token & order code",
)
def claim_benefit(
    benefit_id: int,
    db: Session = Depends(get_db),
    current_user: Student = Depends(get_current_student),
) -> VoucherRedemptionResponse:
    return voucher_service.claim_benefit(db, current_user, benefit_id)


@redemptions_router.get(
    "/my",
    response_model=list[VoucherRedemptionResponse],
    summary="List all digital vouchers/orders claimed by the authenticated student",
)
def get_my_redemptions(
    db: Session = Depends(get_db),
    current_user: Student = Depends(get_current_student),
) -> list[VoucherRedemptionResponse]:
    return voucher_service.list_user_redemptions(db, current_user)


@redemptions_router.get(
    "",
    response_model=list[VoucherRedemptionResponse],
    summary="Search & filter vouchers (super_admin: all or scoped campus; union_manager: own campus only)",
)
def list_redemptions(
    q: str | None = Query(default=None),
    voucher_status: VoucherStatus | None = Query(default=None, alias="status"),
    campus_id: int | None = Query(default=None),
    header_campus_id: int | None = Depends(parse_campus_header),
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> list[VoucherRedemptionResponse]:
    scoped_campus_id = resolve_scoped_campus_id(
        db,
        current_user=current_user,
        requested_campus_id=campus_id,
        header_campus_id=header_campus_id,
        allow_none_for_admin=True,
    )
    return voucher_service.list_all_redemptions(
        db,
        q=q,
        status_filter=voucher_status,
        campus_id=scoped_campus_id,
    )


_verify_limit = rate_limit(
    "redemptions_verify",
    max_requests=30,
    window_seconds=60,
    detail="בוצעו יותר מדי בקשות אימות שוברים. אנא המתינו רגע ונסו שוב.",
)


@redemptions_router.post(
    "/verify",
    response_model=VoucherVerifyResponse,
    dependencies=[Depends(_verify_limit)],
    summary="Verify and optionally redeem a voucher by order_code or qr_token (campus-scoped for union_manager)",
)
def verify_redemption(
    payload: VoucherVerifyRequest,
    db: Session = Depends(get_db),
    staff: Student = Depends(require_union_or_admin),
) -> VoucherVerifyResponse:
    return voucher_service.verify_and_redeem_voucher(db, payload, actor=staff)


@redemptions_router.post(
    "/{redemption_id}/revoke",
    response_model=VoucherRedemptionResponse,
    summary="Revoke an active voucher with reason (super_admin only)",
)
def revoke_redemption(
    redemption_id: int,
    payload: VoucherRevokeRequest,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> VoucherRedemptionResponse:
    return voucher_service.revoke_voucher(
        db,
        redemption_id=redemption_id,
        reason=payload.reason,
        actor=admin,
    )
