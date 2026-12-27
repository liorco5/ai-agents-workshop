from dataclasses import dataclass, field
import json
import time
from typing import Any

from app.agents.llm import LLMProvider
from app.models.agent import AgentProposalType

VALID_PROPOSAL_TYPES = {t.value for t in AgentProposalType}


@dataclass(frozen=True)
class AgentSpec:
    role: str
    hebrew_title: str
    short_label: str
    responsibility: str
    is_supervisor: bool
    capabilities: list[str]
    system_prompt: str


@dataclass
class ProposedActionDraft:
    agent_role: str
    proposal_type: str
    title: str
    payload: dict[str, Any]


@dataclass
class SubAgentResult:
    agent_role: str
    hebrew_title: str
    input_task: str
    summary: str
    findings: list[str] = field(default_factory=list)
    proposals: list[ProposedActionDraft] = field(default_factory=list)
    duration_ms: int = 0
    raw_output: dict[str, Any] = field(default_factory=dict)


class BaseSpecialistAgent:
    """Base worker agent with strict responsibility boundary and structured JSON output."""

    spec: AgentSpec

    async def execute(
        self,
        *,
        task_brief: str,
        mission_prompt: str,
        platform_snapshot: dict[str, Any],
        llm: LLMProvider,
    ) -> SubAgentResult:
        started = time.perf_counter()
        user_prompt = (
            f"משימת העל מהמנהל הראשי:\n{mission_prompt}\n\n"
            f"המשימה הספציפית שלך ({self.spec.hebrew_title}):\n{task_brief}\n\n"
            f"נתוני אמת חיים מהמערכת (PostgreSQL — קמפוס המכללה האקדמית תל אביב-יפו):\n"
            f"{json.dumps(platform_snapshot, ensure_ascii=False)}\n\n"
            "החזר אובייקט JSON תקני בלבד (בעברית ברורה, מבוסס אך ורק על הנתונים שסופקו, ללא המצאת מספרים פיקטיביים) במבנה:\n"
            "{\n"
            '  "summary": "סיכום תמציתי בעברית של הממצאים והעבודה שביצעת",\n'
            '  "findings": ["תובנה 1", "תובנה 2"],\n'
            '  "proposals": [\n'
            "    {\n"
            '      "proposal_type": "אחד מ: announcement_draft | cms_update | benefit_draft | merchant_outreach | ops_action",\n'
            '      "title": "כותרת ברורה לפעולה המוצעת",\n'
            '      "payload": { ... שדות רלוונטיים לסוג ההצעה ... }\n'
            "    }\n"
            "  ]\n"
            "}"
        )

        raw = await llm.generate_json(
            agent_role=self.spec.role,
            system_prompt=self.spec.system_prompt,
            user_prompt=user_prompt,
        )
        duration_ms = max(1, int((time.perf_counter() - started) * 1000))

        summary = str(raw.get("summary") or raw.get("raw_text") or "המשימה הושלמה.").strip()
        raw_findings = raw.get("findings")
        findings = (
            [str(item).strip() for item in raw_findings if str(item).strip()]
            if isinstance(raw_findings, list)
            else []
        )

        proposals: list[ProposedActionDraft] = []
        raw_proposals = raw.get("proposals")
        if isinstance(raw_proposals, list):
            for prop in raw_proposals:
                if not isinstance(prop, dict):
                    continue
                p_type = str(prop.get("proposal_type") or "").strip()
                if p_type not in VALID_PROPOSAL_TYPES:
                    p_type = AgentProposalType.OPS_ACTION.value
                title = str(prop.get("title") or "").strip()
                payload = prop.get("payload")
                if not title:
                    continue
                if not isinstance(payload, dict):
                    payload = {"details": str(payload or "")}
                proposals.append(
                    ProposedActionDraft(
                        agent_role=self.spec.role,
                        proposal_type=p_type,
                        title=title[:240],
                        payload=payload,
                    )
                )

        return SubAgentResult(
            agent_role=self.spec.role,
            hebrew_title=self.spec.hebrew_title,
            input_task=task_brief,
            summary=summary,
            findings=findings,
            proposals=proposals,
            duration_ms=duration_ms,
            raw_output=raw,
        )
