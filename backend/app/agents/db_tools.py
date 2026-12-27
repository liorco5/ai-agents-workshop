from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import (
    Announcement,
    Benefit,
    Campaign,
    Campus,
    DemandRequest,
    Event,
    SiteConfig,
    Student,
    UserRole,
    VoucherRedemption,
    VoucherStatus,
)
from app.routers.site_config import _build_merged_response


def build_platform_snapshot(
    db: Session,
    *,
    target_campaign_id: int | None = None,
) -> dict[str, Any]:
    """Build a strictly read-only live PostgreSQL/SQLite operational snapshot for AI agents."""
    now = datetime.now(timezone.utc)
    soon_cutoff = now + timedelta(days=14)

    # Primary active campus (MTA launch campus)
    active_campuses = list(
        db.scalars(
            select(Campus).where(Campus.is_active.is_(True)).order_by(Campus.id.asc())
        ).all()
    )
    primary_campus = active_campuses[0] if active_campuses else None

    student_count = (
        db.scalar(
            select(func.count(Student.id)).where(
                Student.role == UserRole.STUDENT.value,
                Student.is_active.is_(True),
            )
        )
        or 0
    )

    # Campaigns with live demand counts
    campaigns = list(db.scalars(select(Campaign).order_by(Campaign.created_at.desc())).all())
    demand_counts_rows = db.execute(
        select(DemandRequest.campaign_id, func.count(DemandRequest.id)).group_by(
            DemandRequest.campaign_id
        )
    ).all()
    demand_counts = {cid: int(cnt) for cid, cnt in demand_counts_rows}

    campaign_items: list[dict[str, Any]] = []
    campaigns_near_goal: list[dict[str, Any]] = []
    for c in campaigns:
        interested = demand_counts.get(c.id, 0)
        threshold = max(c.target_threshold, 1)
        pct = min(100, round((interested / threshold) * 100))
        entry = {
            "id": c.id,
            "title": c.title,
            "category": c.category,
            "location": c.location,
            "target_budget": c.target_budget,
            "target_threshold": c.target_threshold,
            "interested_count": interested,
            "progress_percentage": pct,
            "status": c.status,
            "missing_to_goal": max(0, c.target_threshold - interested),
        }
        campaign_items.append(entry)
        if pct >= 60 and c.status == "Collecting Demand":
            campaigns_near_goal.append(entry)

    campaign_items.sort(key=lambda x: x["interested_count"], reverse=True)

    target_campaign = None
    if target_campaign_id is not None:
        target_campaign = next(
            (c for c in campaign_items if c["id"] == target_campaign_id), None
        )

    # Recent demand notes (anonymized — no student emails/PII)
    recent_demands = list(
        db.scalars(
            select(DemandRequest).order_by(DemandRequest.created_at.desc()).limit(15)
        ).all()
    )
    demand_notes = [
        {
            "campaign_id": d.campaign_id,
            "max_budget": d.max_budget,
            "notes": d.notes,
        }
        for d in recent_demands
        if d.notes
    ]

    # Benefits & low-stock / expiring alerts
    benefits = list(db.scalars(select(Benefit).order_by(Benefit.created_at.desc())).all())
    voucher_counts_rows = db.execute(
        select(VoucherRedemption.benefit_id, func.count(VoucherRedemption.id)).group_by(
            VoucherRedemption.benefit_id
        )
    ).all()
    voucher_counts = {bid: int(cnt) for bid, cnt in voucher_counts_rows}

    benefit_items: list[dict[str, Any]] = []
    low_stock_or_expiring: list[dict[str, Any]] = []
    for b in benefits:
        claimed = voucher_counts.get(b.id, 0)
        remaining = (
            max(0, b.max_claims - claimed) if b.max_claims is not None else None
        )
        expiring_soon = False
        if b.expires_at is not None:
            exp_dt = (
                b.expires_at
                if b.expires_at.tzinfo is not None
                else b.expires_at.replace(tzinfo=timezone.utc)
            )
            expiring_soon = exp_dt <= soon_cutoff
        item = {
            "id": b.id,
            "title": b.title,
            "merchant_name": b.merchant_name,
            "category": b.category,
            "discount_label": b.discount_label,
            "price": b.price,
            "original_price": b.original_price,
            "is_active": b.is_active,
            "claimed_count": claimed,
            "max_claims": b.max_claims,
            "remaining_stock": remaining,
            "expiring_soon": expiring_soon,
        }
        benefit_items.append(item)
        if b.is_active and (
            (remaining is not None and remaining <= 10) or expiring_soon
        ):
            low_stock_or_expiring.append(item)

    # Voucher redemption metrics
    total_vouchers = db.scalar(select(func.count(VoucherRedemption.id))) or 0
    redeemed_vouchers = (
        db.scalar(
            select(func.count(VoucherRedemption.id)).where(
                VoucherRedemption.status == VoucherStatus.REDEEMED.value
            )
        )
        or 0
    )
    active_vouchers = (
        db.scalar(
            select(func.count(VoucherRedemption.id)).where(
                VoucherRedemption.status == VoucherStatus.ACTIVE.value
            )
        )
        or 0
    )
    redemption_rate = (
        round((redeemed_vouchers / total_vouchers) * 100, 1)
        if total_vouchers > 0
        else 0.0
    )

    # Latest announcements & events
    announcements = list(
        db.scalars(
            select(Announcement).order_by(Announcement.created_at.desc()).limit(6)
        ).all()
    )
    events_count = db.scalar(select(func.count(Event.id))) or 0

    # Current SiteConfig landing copy
    site_row = db.query(SiteConfig).filter(SiteConfig.id == "default").first()
    site_cfg = _build_merged_response(site_row)

    return {
        "generated_at": now.isoformat(),
        "campus": {
            "id": primary_campus.id if primary_campus else None,
            "name": primary_campus.name
            if primary_campus
            else "המכללה האקדמית תל אביב-יפו",
            "code": primary_campus.code if primary_campus else "mta",
        },
        "kpis": {
            "active_students": int(student_count),
            "total_campaigns": len(campaign_items),
            "total_demand_requests": sum(demand_counts.values()),
            "active_benefits": sum(1 for b in benefit_items if b["is_active"]),
            "total_vouchers": int(total_vouchers),
            "active_vouchers": int(active_vouchers),
            "redeemed_vouchers": int(redeemed_vouchers),
            "redemption_conversion_rate_pct": redemption_rate,
            "events_count": int(events_count),
        },
        "target_campaign": target_campaign,
        "campaigns": campaign_items[:10],
        "campaigns_near_goal": campaigns_near_goal[:5],
        "recent_demand_notes": demand_notes[:10],
        "benefits": benefit_items[:10],
        "low_stock_or_expiring_benefits": low_stock_or_expiring[:5],
        "recent_announcements": [
            {"id": a.id, "title": a.title, "tag": a.tag, "pinned": a.pinned}
            for a in announcements
        ],
        "current_landing_cms": {
            "hero_badge": site_cfg.pages.landing.hero_badge,
            "hero_title": site_cfg.pages.landing.hero_title,
            "hero_subtitle": site_cfg.pages.landing.hero_subtitle,
            "primary_cta_label": site_cfg.pages.landing.primary_cta_label,
            "closing_title": site_cfg.pages.landing.closing_title,
        },
    }
