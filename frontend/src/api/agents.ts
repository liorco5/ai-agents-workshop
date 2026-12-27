import { apiRequest } from './client';
import type {
  AgentRosterResponse,
  AgentRun,
  ProposalActionResponse,
} from '../types';

export function fetchAgentRoster(): Promise<AgentRosterResponse> {
  return apiRequest<AgentRosterResponse>('/admin/agents/roster');
}

export function listAgentRuns(limit = 20): Promise<AgentRun[]> {
  return apiRequest<AgentRun[]>(`/admin/agents/runs?limit=${limit}`);
}

export function getAgentRun(runId: number): Promise<AgentRun> {
  return apiRequest<AgentRun>(`/admin/agents/runs/${runId}`);
}

export function createAgentRun(payload: {
  mission_prompt: string;
  target_campaign_id?: number | null;
}): Promise<AgentRun> {
  return apiRequest<AgentRun>('/admin/agents/runs', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function approveAgentProposal(
  proposalId: number,
  payloadOverride?: Record<string, unknown>,
): Promise<ProposalActionResponse> {
  return apiRequest<ProposalActionResponse>(
    `/admin/agents/proposals/${proposalId}/approve`,
    {
      method: 'POST',
      body: JSON.stringify(
        payloadOverride ? { payload_override: payloadOverride } : {},
      ),
    },
  );
}

export function rejectAgentProposal(
  proposalId: number,
): Promise<ProposalActionResponse> {
  return apiRequest<ProposalActionResponse>(
    `/admin/agents/proposals/${proposalId}/reject`,
    {
      method: 'POST',
    },
  );
}
