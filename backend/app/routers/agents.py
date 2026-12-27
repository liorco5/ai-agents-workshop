from datetime import datetime, timezone
import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import ValidationError
from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.agents.chief_orchestrator import (
    ALL_AGENT_SPECS,
    run_chief_orchestrator_mission,
)
from app.agents.llm import (
    LLMConfigurationError,
    LLMExecutionError,
    MISSING_KEY_HEBREW_MESSAGE,
    get_llm_provider,
)
from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.models import (
    AgentProposal,
    AgentProposalStatus,
    AgentProposalType,
    AgentRun,
    AgentRunStatus,
    Announcement,
    Benefit,
    Campus,
    SiteConfig,
    Student,
)
from app.routers.deps import require_super_admin
from app.routers.site_config import (
    DEFAULT_ROW_ID,
    _build_merged_response,
    _deep_merge,
)
from app.schemas.agent import (
    AgentProposalResponse,
    AgentRosterItem,
    AgentRosterResponse,
    AgentRunResponse,
    ApproveProposalRequest,
    CreateAgentRunRequest,
    ProposalActionResponse,
)
from app.schemas.site_config import SitePagesConfig, SiteThemeConfig
from app.services.audit_service import record_audit

router = APIRouter(prefix="/admin/agents", tags=["Multi-Agent Command Center (Admin)"])

ROLE_TITLES: dict[str, str] = {spec.role: spec.hebrew_title for spec in ALL_AGENT_SPECS}

LANDING_KEYS = {
    "hero_badge",
    "hero_title",
    "hero_subtitle",
    "primary_cta_label",
    "secondary_cta_label",
    "hero_image_url",
    "marquee_items",
    "how_it_works_kicker",
    "how_it_works_title",
    "how_it_works_steps",
    "live_pulse_badge",
    "live_pulse_title",
    "live_pulse_subtitle",
    "campus_hub_kicker",
    "campus_hub_title",
    "campus_hub_rows",
    "faq_kicker",
    "faq_title",
    "faq_items",
    "closing_badge",
    "closing_title",
    "closing_subtitle",
    "closing_cta_label",
    "footer_tagline",
}


def _safe_json_loads(raw: str | None, fallback: Any) -> Any:
    if not raw:
        return fallback
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        return fallback


def _serialize_proposal(prop: AgentProposal) -> AgentProposalResponse:
    payload = _safe_json_loads(prop.payload_json, {})
    if not isinstance(payload, dict):
        payload = {"value": payload}
    return AgentProposalResponse(
        id=prop.id,
        run_id=prop.run_id,
        agent_role=prop.agent_role,
        agent_hebrew_title=ROLE_TITLES.get(prop.agent_role, prop.agent_role),
        proposal_type=prop.proposal_type,
        title=prop.title,
        payload=payload,
        status=prop.status,
        reviewed_by_id=prop.reviewed_by_id,
        reviewed_at=prop.reviewed_at,
        created_at=prop.created_at,
    )


def _serialize_run(run: AgentRun) -> AgentRunResponse:
    plan = _safe_json_loads(run.chief_plan_json, {})
    if not isinstance(plan, dict):
        plan = {}
    trace = _safe_json_loads(run.steps_trace_json, [])
    if not isinstance(trace, list):
        trace = []
    return AgentRunResponse(
        id=run.id,
        triggered_by_id=run.triggered_by_id,
        mission_prompt=run.mission_prompt,
        status=run.status,
        chief_plan=plan,
        steps_trace=trace,
        executive_summary=run.executive_summary or "",
        created_at=run.created_at,
        completed_at=run.completed_at,
        proposals=[_serialize_proposal(p) for p in (run.proposals or [])],
    )


def _get_primary_launch_campus(db: Session) -> Campus | None:
    mta = db.scalar(select(Campus).where(Campus.code == "mta"))
    if mta is not None:
        return mta
    return db.scalar(
        select(Campus).where(Campus.is_active.is_(True)).order_by(Campus.id.asc())
    )


def _refresh_parent_run_status(db: Session, run_id: int) -> str:
    run = db.get(AgentRun, run_id)
    if run is None:
        return AgentRunStatus.COMPLETED.value
    pending_count = (
        db.scalar(
            select(func.count(AgentProposal.id)).where(
                AgentProposal.run_id == run_id,
                AgentProposal.status == AgentProposalStatus.PENDING.value,
            )
        )
        or 0
    )
    if pending_count == 0 and run.status == AgentRunStatus.AWAITING_APPROVAL.value:
        run.status = AgentRunStatus.COMPLETED.value
        db.add(run)
    return run.status


@router.get("/roster", response_model=AgentRosterResponse)
def get_agents_roster(
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> AgentRosterResponse:
    """Return the 5-agent org hierarchy, live task counts, and Gemini API readiness."""
    llm = get_llm_provider()
    llm_ready = llm.is_configured()

    total_runs = int(db.scalar(select(func.count(AgentRun.id))) or 0)
    pending_proposals_count = int(
        db.scalar(
            select(func.count(AgentProposal.id)).where(
                AgentProposal.status == AgentProposalStatus.PENDING.value
            )
        )
        or 0
    )

    # Count actual delegated executions from persisted run traces + proposals
    role_counts: dict[str, int] = {spec.role: 0 for spec in ALL_AGENT_SPECS}
    role_counts["chief_orchestrator"] = total_runs

    run_traces = db.scalars(select(AgentRun.steps_trace_json)).all()
    for raw_trace in run_traces:
        steps = _safe_json_loads(raw_trace, [])
        if not isinstance(steps, list):
            continue
        for step in steps:
            if isinstance(step, dict) and step.get("phase") == "delegate":
                r = str(step.get("agent_role") or "")
                if r in role_counts:
                    role_counts[r] += 1

    roster_items = [
        AgentRosterItem(
            role=spec.role,
            hebrew_title=spec.hebrew_title,
            short_label=spec.short_label,
            responsibility=spec.responsibility,
            is_supervisor=spec.is_supervisor,
            capabilities=spec.capabilities,
            status="ready" if llm_ready else "missing_api_key",
            tasks_handled=role_counts.get(spec.role, 0),
        )
        for spec in ALL_AGENT_SPECS
    ]

    return AgentRosterResponse(
        llm_ready=llm_ready,
        llm_model=llm.model_name,
        llm_message=(
            f"מחובר ומוכן להרצה ({llm.model_name})"
            if llm_ready
            else MISSING_KEY_HEBREW_MESSAGE
        ),
        total_runs=total_runs,
        pending_proposals_count=pending_proposals_count,
        agents=roster_items,
    )


_agent_run_limit = rate_limit(
    "admin_agent_runs",
    max_requests=6,
    window_seconds=60,
    detail="בוצעו יותר מדי הרצות של צוות הסוכנים בדקה האחרונה. אנא המתינו דקה ונסו שוב.",
)


@router.post(
    "/runs",
    response_model=AgentRunResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(_agent_run_limit)],
)
async def trigger_agent_run(
    payload: CreateAgentRunRequest,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> AgentRunResponse:
    """Launch a new Chief Orchestrator mission (super_admin only, rate limited)."""
    llm = get_llm_provider()
    if not llm.is_configured():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=MISSING_KEY_HEBREW_MESSAGE,
        )

    try:
        run = await run_chief_orchestrator_mission(
            db,
            triggered_by_id=admin.id,
            mission_prompt=payload.mission_prompt,
            target_campaign_id=payload.target_campaign_id,
            llm=llm,
        )
    except LLMConfigurationError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        ) from exc
    except LLMExecutionError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    record_audit(
        db,
        actor=admin,
        action="agent.run.create",
        entity_type="agent_run",
        entity_id=run.id,
        details={
            "mission_prompt": payload.mission_prompt[:200],
            "status": run.status,
            "proposals_generated": len(run.proposals),
        },
    )
    db.commit()

    hydrated = db.scalar(
        select(AgentRun)
        .options(selectinload(AgentRun.proposals))
        .where(AgentRun.id == run.id)
    )
    return _serialize_run(hydrated or run)


@router.get("/runs", response_model=list[AgentRunResponse])
def list_agent_runs(
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> list[AgentRunResponse]:
    """List recent multi-agent runs with traces and HITL proposals."""
    runs = list(
        db.scalars(
            select(AgentRun)
            .options(selectinload(AgentRun.proposals))
            .order_by(AgentRun.created_at.desc(), AgentRun.id.desc())
            .limit(limit)
        ).all()
    )
    return [_serialize_run(r) for r in runs]


@router.get("/runs/{run_id}", response_model=AgentRunResponse)
def get_agent_run(
    run_id: int,
    db: Session = Depends(get_db),
    _admin: Student = Depends(require_super_admin),
) -> AgentRunResponse:
    """Get a single multi-agent run with full step trace and proposals."""
    run = db.scalar(
        select(AgentRun)
        .options(selectinload(AgentRun.proposals))
        .where(AgentRun.id == run_id)
    )
    if run is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הרצת הסוכנים המבוקשת לא נמצאה",
        )
    return _serialize_run(run)


def _execute_approved_proposal(
    db: Session,
    *,
    proposal: AgentProposal,
    payload: dict[str, Any],
    admin: Student,
) -> tuple[str, int | str | None]:
    """Execute the approved HITL proposal safely against real PostgreSQL tables."""
    ptype = proposal.proposal_type

    if ptype == AgentProposalType.ANNOUNCEMENT_DRAFT.value:
        campus = _get_primary_launch_campus(db)
        if campus is None:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="לא נמצא קמפוס פעיל לפרסום ההודעה",
            )
        title = str(payload.get("title") or proposal.title).strip()[:160]
        body = str(payload.get("body") or "").strip()
        if not body:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="תוכן ההודעה חסר — יש להשלים לפני אישור",
            )
        tag = str(payload.get("tag") or "עדכון אגודה").strip()[:40]
        pinned = bool(payload.get("pinned", False))
        image_url = str(payload.get("image_url") or "").strip() or None

        ann = Announcement(
            campus_id=campus.id,
            author_id=admin.id,
            title=title,
            body=body,
            tag=tag,
            pinned=pinned,
            image_url=image_url,
        )
        db.add(ann)
        db.flush()
        return f"ההודעה ״{ann.title}״ פורסמה בלוח הודעות האגודה של {campus.name}", ann.id

    if ptype == AgentProposalType.CMS_UPDATE.value:
        row = db.query(SiteConfig).filter(SiteConfig.id == DEFAULT_ROW_ID).first()
        current = _build_merged_response(row)
        theme_dict = current.theme.model_dump()
        pages_dict = current.pages.model_dump()

        if isinstance(payload.get("theme"), dict):
            theme_dict = _deep_merge(theme_dict, payload["theme"])
        if isinstance(payload.get("pages"), dict):
            pages_dict = _deep_merge(pages_dict, payload["pages"])
        if isinstance(payload.get("landing"), dict):
            pages_dict["landing"] = _deep_merge(pages_dict["landing"], payload["landing"])

        # Also accept flat landing keys directly on payload
        flat_landing = {k: v for k, v in payload.items() if k in LANDING_KEYS and v is not None}
        if flat_landing:
            pages_dict["landing"] = _deep_merge(pages_dict["landing"], flat_landing)

        try:
            validated_theme = SiteThemeConfig.model_validate(theme_dict)
            validated_pages = SitePagesConfig.model_validate(pages_dict)
        except ValidationError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="הצעת עדכון ה-CMS מכילה ערכי צבע או קישורים שאינם בטוחים",
            ) from exc

        now = datetime.now(timezone.utc)
        theme_str = json.dumps(validated_theme.model_dump(), ensure_ascii=False)
        pages_str = json.dumps(validated_pages.model_dump(), ensure_ascii=False)

        if row is None:
            row = SiteConfig(
                id=DEFAULT_ROW_ID,
                theme_json=theme_str,
                pages_json=pages_str,
                updated_at=now,
                updated_by_id=admin.id,
            )
            db.add(row)
        else:
            row.theme_json = theme_str
            row.pages_json = pages_str
            row.updated_at = now
            row.updated_by_id = admin.id
        db.flush()
        return "עדכון ה-CMS פורסם בהצלחה לאתר החי", DEFAULT_ROW_ID

    if ptype == AgentProposalType.BENEFIT_DRAFT.value:
        campus = _get_primary_launch_campus(db)
        title = str(payload.get("title") or proposal.title).strip()[:160]
        merchant_name = str(payload.get("merchant_name") or "בית עסק שותף").strip()[:120]
        category = str(payload.get("category") or "כללי").strip()[:80]
        discount_label = str(payload.get("discount_label") or "הטבת סטודנטים").strip()[:64]
        description = str(payload.get("description") or title).strip()
        try:
            price = max(0, int(payload.get("price") or 0))
            original_price = max(0, int(payload.get("original_price") or price))
        except (TypeError, ValueError):
            price, original_price = 0, 0
        is_active = bool(payload.get("activate_immediately", False))

        benefit = Benefit(
            campus_id=campus.id if campus else None,
            title=title,
            merchant_name=merchant_name,
            category=category,
            discount_label=discount_label,
            price=price,
            original_price=original_price,
            description=description,
            image_url=str(payload.get("image_url") or "").strip() or None,
            max_per_user=1,
            is_active=is_active,
        )
        db.add(benefit)
        db.flush()
        state_label = "פעילה" if is_active else "מושהית לבדיקה סופית"
        return f"טיוטת ההטבה ״{benefit.title}״ נשמרה במערכת ({state_label})", benefit.id

    if ptype == AgentProposalType.MERCHANT_OUTREACH.value:
        return "תיק הפנייה לספקים אושר ונשמר כחומר מוכן לשליחה", proposal.id

    return "הפעולה התפעולית אושרה ותועדה ביומן המערכת", proposal.id


@router.post("/proposals/{proposal_id}/approve", response_model=ProposalActionResponse)
def approve_agent_proposal(
    proposal_id: int,
    body: ApproveProposalRequest | None = None,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> ProposalActionResponse:
    """Approve an HITL proposal, execute its real DB action, and record AuditLog."""
    proposal = db.get(AgentProposal, proposal_id)
    if proposal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הצעת הפעולה לא נמצאה",
        )
    if proposal.status != AgentProposalStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="הצעה זו כבר טופלה בעבר",
        )

    effective_payload = _safe_json_loads(proposal.payload_json, {})
    if not isinstance(effective_payload, dict):
        effective_payload = {}
    if body and isinstance(body.payload_override, dict):
        effective_payload = _deep_merge(effective_payload, body.payload_override)
        proposal.payload_json = json.dumps(effective_payload, ensure_ascii=False)

    exec_message, created_id = _execute_approved_proposal(
        db,
        proposal=proposal,
        payload=effective_payload,
        admin=admin,
    )

    proposal.status = AgentProposalStatus.APPROVED.value
    proposal.reviewed_by_id = admin.id
    proposal.reviewed_at = datetime.now(timezone.utc)
    db.add(proposal)
    db.flush()

    run_status = _refresh_parent_run_status(db, proposal.run_id)

    record_audit(
        db,
        actor=admin,
        action="agent.proposal.approve",
        entity_type="agent_proposal",
        entity_id=proposal.id,
        details={
            "run_id": proposal.run_id,
            "agent_role": proposal.agent_role,
            "proposal_type": proposal.proposal_type,
            "title": proposal.title,
            "created_entity_id": created_id,
            "execution_message": exec_message,
        },
    )
    db.commit()
    db.refresh(proposal)

    return ProposalActionResponse(
        proposal=_serialize_proposal(proposal),
        execution_message=exec_message,
        created_entity_id=created_id,
        run_status=run_status,
    )


@router.post("/proposals/{proposal_id}/reject", response_model=ProposalActionResponse)
def reject_agent_proposal(
    proposal_id: int,
    db: Session = Depends(get_db),
    admin: Student = Depends(require_super_admin),
) -> ProposalActionResponse:
    """Reject an HITL proposal and record AuditLog."""
    proposal = db.get(AgentProposal, proposal_id)
    if proposal is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="הצעת הפעולה לא נמצאה",
        )
    if proposal.status != AgentProposalStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="הצעה זו כבר טופלה בעבר",
        )

    proposal.status = AgentProposalStatus.REJECTED.value
    proposal.reviewed_by_id = admin.id
    proposal.reviewed_at = datetime.now(timezone.utc)
    db.add(proposal)
    db.flush()

    run_status = _refresh_parent_run_status(db, proposal.run_id)

    record_audit(
        db,
        actor=admin,
        action="agent.proposal.reject",
        entity_type="agent_proposal",
        entity_id=proposal.id,
        details={
            "run_id": proposal.run_id,
            "agent_role": proposal.agent_role,
            "proposal_type": proposal.proposal_type,
            "title": proposal.title,
        },
    )
    db.commit()
    db.refresh(proposal)

    return ProposalActionResponse(
        proposal=_serialize_proposal(proposal),
        execution_message="הצעת הפעולה נדחתה ותועדה ביומן הביקורת",
        created_entity_id=None,
        run_status=run_status,
    )
