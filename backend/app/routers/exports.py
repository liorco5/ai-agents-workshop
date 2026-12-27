import csv
import io
from fastapi import APIRouter, Depends, Response
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.campaign import Campaign
from app.models.demand_request import DemandRequest
from app.models.student import Student, UserRole
from app.routers.deps import require_union_or_admin
from app.services import voucher_service

router = APIRouter(prefix="/exports", tags=["Exports"])

UTF8_BOM = "\ufeff"


def _csv_safe(value: object) -> str:
    """Neutralize spreadsheet formula injection (Excel DDE) while preserving clean Hebrew text."""
    text = "" if value is None else str(value)
    stripped = text.lstrip(" ")
    if (text and text[0] in ("=", "+", "-", "@", "\t", "\r")) or (
        stripped and stripped[0] in ("=", "+", "-", "@")
    ):
        return f"'{text}"
    return text


def _build_csv_bytes(headers: list[str], rows: list[list[object]]) -> bytes:
    buf = io.StringIO()
    buf.write(UTF8_BOM)
    writer = csv.writer(buf, quoting=csv.QUOTE_MINIMAL)
    writer.writerow(headers)
    for row in rows:
        writer.writerow([_csv_safe(cell) for cell in row])
    return buf.getvalue().encode("utf-8")


@router.get(
    "/campaigns.csv",
    summary="Export campaign participants summary as Hebrew Excel-ready UTF-8 BOM CSV",
)
def export_campaigns_csv(
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> Response:
    campaigns = db.scalars(
        select(Campaign).order_by(Campaign.created_at.desc(), Campaign.id.desc())
    ).all()

    counts_map = {
        cid: int(cnt)
        for cid, cnt in db.execute(
            select(DemandRequest.campaign_id, func.count(DemandRequest.id)).group_by(
                DemandRequest.campaign_id
            )
        ).all()
    }

    # Strict campus scoping: union managers NEVER export campaigns outside their own campus
    campus_name = (
        current_user.campus_obj.name
        if current_user.campus_obj is not None
        else current_user.campus
    )
    if current_user.role != UserRole.SUPER_ADMIN.value:
        target_campaigns = [
            c
            for c in campaigns
            if campus_name and (campus_name in c.location or campus_name in c.title)
        ]
    else:
        target_campaigns = campaigns

    headers = [
        "מזהה קמפיין",
        "כותרת קמפיין",
        "קטגוריה",
        "מיקום / קמפוס",
        "תקציב יעד (₪)",
        "מתעניינים רשומים",
        "יעד מינימלי",
        "אחוז התקדמות (%)",
        "סטטוס",
        "תאריך יצירה",
    ]
    rows: list[list[object]] = []
    for c in target_campaigns:
        interested = counts_map.get(c.id, 0)
        progress = (
            min(100.0, round((interested / c.target_threshold) * 100.0, 1))
            if c.target_threshold > 0
            else 0.0
        )
        rows.append(
            [
                c.id,
                c.title,
                c.category,
                c.location,
                c.target_budget,
                interested,
                c.target_threshold,
                progress,
                c.status,
                c.created_at.strftime("%Y-%m-%d %H:%M") if c.created_at else "",
            ]
        )

    csv_bytes = _build_csv_bytes(headers, rows)
    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8-sig",
        headers={
            "Content-Disposition": 'attachment; filename="student-power-campaigns.csv"',
            "Cache-Control": "no-store",
        },
    )


@router.get(
    "/redemptions.csv",
    summary="Export voucher redemptions log as Hebrew Excel-ready UTF-8 BOM CSV",
)
def export_redemptions_csv(
    db: Session = Depends(get_db),
    current_user: Student = Depends(require_union_or_admin),
) -> Response:
    scoped_campus_id = (
        None
        if current_user.role == UserRole.SUPER_ADMIN.value
        else current_user.campus_id
    )
    redemptions = voucher_service.list_all_redemptions(
        db,
        campus_id=scoped_campus_id,
    )

    status_hebrew = {
        "active": "בתוקף למימוש",
        "redeemed": "מומש",
        "revoked": "בוטל",
        "expired": "פג תוקף",
    }

    headers = [
        "קוד הזמנה",
        "סטטוס",
        "שם ההטבה",
        "בית עסק",
        "הנחה",
        "מחיר הטבה (₪)",
        "שם סטודנט",
        "אימייל סטודנט",
        "מוסד לימודים",
        "תאריך הפקה",
        "תאריך מימוש",
        "סיבת ביטול",
    ]
    rows: list[list[object]] = []
    for v in redemptions:
        rows.append(
            [
                v.order_code,
                status_hebrew.get(v.status.value, v.status.value),
                v.benefit_title,
                v.merchant_name,
                v.discount_label,
                v.price,
                v.student_name,
                v.student_email,
                v.student_campus,
                v.created_at.strftime("%Y-%m-%d %H:%M") if v.created_at else "",
                v.redeemed_at.strftime("%Y-%m-%d %H:%M") if v.redeemed_at else "",
                v.revoke_reason or "",
            ]
        )

    csv_bytes = _build_csv_bytes(headers, rows)
    return Response(
        content=csv_bytes,
        media_type="text/csv; charset=utf-8-sig",
        headers={
            "Content-Disposition": 'attachment; filename="student-power-redemptions.csv"',
            "Cache-Control": "no-store",
        },
    )
