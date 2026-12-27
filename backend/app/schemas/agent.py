from datetime import datetime
from typing import Any
from pydantic import BaseModel, Field


class AgentRosterItem(BaseModel):
    role: str
    hebrew_title: str
    short_label: str
    responsibility: str
    is_supervisor: bool
    capabilities: list[str]
    status: str  # "ready" | "missing_api_key"
    tasks_handled: int


class AgentRosterResponse(BaseModel):
    llm_ready: bool
    llm_model: str
    llm_message: str
    total_runs: int
    pending_proposals_count: int
    agents: list[AgentRosterItem]


class CreateAgentRunRequest(BaseModel):
    mission_prompt: str = Field(..., min_length=3, max_length=2000)
    target_campaign_id: int | None = None


class AgentProposalResponse(BaseModel):
    id: int
    run_id: int
    agent_role: str
    agent_hebrew_title: str
    proposal_type: str
    title: str
    payload: dict[str, Any]
    status: str
    reviewed_by_id: int | None
    reviewed_at: datetime | None
    created_at: datetime


class AgentRunResponse(BaseModel):
    id: int
    triggered_by_id: int | None
    mission_prompt: str
    status: str
    chief_plan: dict[str, Any]
    steps_trace: list[dict[str, Any]]
    executive_summary: str
    created_at: datetime
    completed_at: datetime | None
    proposals: list[AgentProposalResponse]


class ApproveProposalRequest(BaseModel):
    payload_override: dict[str, Any] | None = None


class ProposalActionResponse(BaseModel):
    proposal: AgentProposalResponse
    execution_message: str
    created_entity_id: int | str | None = None
    run_status: str
