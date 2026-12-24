import type {
  Campaign,
  CampaignListResponse,
  CampaignStatus,
  CreateDemandPayload,
  JoinCampaignPayload,
  StudentDashboardResponse,
} from '../types';
import { apiRequest } from './client';

export interface CampaignFilters {
  category?: string;
  status?: CampaignStatus;
  search?: string;
}

export function listCampaigns(
  filters: CampaignFilters = {},
): Promise<CampaignListResponse> {
  const params = new URLSearchParams();
  if (filters.category) params.set('category', filters.category);
  if (filters.status) params.set('status', filters.status);
  if (filters.search?.trim()) params.set('search', filters.search.trim());

  const query = params.toString();
  return apiRequest<CampaignListResponse>(
    query ? `/campaigns?${query}` : '/campaigns',
  );
}

export function createDemandCampaign(
  payload: CreateDemandPayload,
): Promise<Campaign> {
  return apiRequest<Campaign>('/demands', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function joinCampaign(
  campaignId: number,
  payload?: JoinCampaignPayload,
): Promise<Campaign> {
  return apiRequest<Campaign>(`/campaigns/${campaignId}/join`, {
    method: 'POST',
    body: payload ? JSON.stringify(payload) : undefined,
  });
}

export function leaveCampaign(campaignId: number): Promise<Campaign> {
  return apiRequest<Campaign>(`/campaigns/${campaignId}/join`, {
    method: 'DELETE',
  });
}

export function fetchMyDashboard(): Promise<StudentDashboardResponse> {
  return apiRequest<StudentDashboardResponse>('/demands/me');
}
