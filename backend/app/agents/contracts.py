from datetime import datetime, timezone
from typing import Any, Literal
from pydantic import BaseModel, Field


class AgentTask(BaseModel):
    """Structured task delegated by the Orchestrator to a specialist agent."""

    task_id: str
    objective: str
    agent_role: Literal[
        "orchestrator",
        "market_research",
        "merchant_discovery",
        "merchant_matching",
        "outreach",
        "negotiation",
        "offer_evaluation",
        "trust_verification",
    ]
    campaign_id: int
    inputs: dict[str, Any] = Field(default_factory=dict)
    permitted_tools: list[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AgentResult(BaseModel):
    """Structured result returned by an agent node inside a LangGraph workflow."""

    task_id: str
    status: Literal["completed", "needs_approval", "escalated", "failed"]
    data: dict[str, Any] = Field(default_factory=dict)
    sources: list[str] = Field(default_factory=list)
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    assumptions: list[str] = Field(default_factory=list)
    errors: list[str] = Field(default_factory=list)
    recommended_next_step: str | None = None


class CampaignMissionState(BaseModel):
    """Shared mission state schema ready for Phase 2 LangGraph StateGraph checkpoints."""

    campaign_id: int
    category: str
    location: str
    target_budget: int
    interested_count: int
    stage: Literal[
        "collecting_demand",
        "qualified",
        "researching",
        "outreach",
        "negotiation",
        "offers_ready",
    ] = "collecting_demand"
    discovered_merchants: list[dict[str, Any]] = Field(default_factory=list)
    offers: list[dict[str, Any]] = Field(default_factory=list)
    blockers: list[str] = Field(default_factory=list)
