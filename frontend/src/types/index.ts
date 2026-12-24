export type CampaignStatus = 'Collecting Demand' | 'Qualified' | 'Researching';

export interface Student {
  id: number;
  full_name: string;
  email: string;
  campus: string;
  is_verified: boolean;
  created_at: string;
}

export interface AuthTokenResponse {
  access_token: string;
  token_type: string;
  student: Student;
}

export interface Campaign {
  id: number;
  title: string;
  category: string;
  location: string;
  target_budget: number;
  target_threshold: number;
  status: CampaignStatus;
  description: string | null;
  created_at: string;
  interested_count: number;
  progress_percentage: number;
  is_joined: boolean;
}

export interface CampaignListResponse {
  items: Campaign[];
  total: number;
}

export interface CreateDemandPayload {
  title: string;
  category: string;
  location: string;
  target_budget: number;
  target_threshold: number;
  notes?: string;
}

export interface JoinCampaignPayload {
  max_budget?: number;
  notes?: string;
}

export interface StudentDemandItem {
  demand_id: number;
  max_budget: number;
  notes: string | null;
  joined_at: string;
  campaign: Campaign;
}

export interface StudentDashboardResponse {
  total_joined: number;
  collecting_count: number;
  qualified_count: number;
  researching_count: number;
  items: StudentDemandItem[];
}
