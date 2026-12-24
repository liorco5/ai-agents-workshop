export type UserRole = 'student' | 'union_manager' | 'super_admin';

export type CampaignStatus = 'Collecting Demand' | 'Qualified' | 'Researching';

export type VoucherStatus = 'active' | 'redeemed' | 'expired';

export interface Campus {
  id: number;
  name: string;
  primary_color: string;
  secondary_color: string;
  banner_title: string;
  banner_subtitle: string;
  banner_image_url: string | null;
  created_at: string;
}

export interface Student {
  id: number;
  full_name: string;
  email: string;
  campus: string;
  campus_id: number | null;
  role: UserRole;
  is_verified: boolean;
  created_at: string;
  campus_info: Campus | null;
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

export interface Announcement {
  id: number;
  title: string;
  body: string;
  tag: string;
  pinned: boolean;
  image_url: string | null;
  campus_id: number;
  created_at: string;
}

export interface CampusEvent {
  id: number;
  title: string;
  date_text: string;
  location: string;
  image_url: string | null;
  campus_id: number;
  created_at: string;
}

export interface Benefit {
  id: number;
  title: string;
  merchant_name: string;
  discount_label: string;
  price: number;
  original_price: number;
  description: string;
  image_url: string | null;
  campus_id: number | null;
  campus_name: string | null;
  is_active: boolean;
  created_at: string;
}

export interface VoucherRedemption {
  id: number;
  user_id: number;
  student_name: string;
  student_campus: string;
  benefit_id: number;
  benefit_title: string;
  merchant_name: string;
  discount_label: string;
  price: number;
  original_price: number;
  benefit_image_url: string | null;
  order_code: string;
  qr_token: string;
  status: VoucherStatus;
  created_at: string;
  redeemed_at: string | null;
}

export interface VoucherVerifyResponse {
  valid: boolean;
  message: string;
  redemption: VoucherRedemption | null;
}

export interface AdminOverview {
  total_users: number;
  total_campuses: number;
  total_campaigns: number;
  total_demands: number;
  total_benefits: number;
  total_redemptions: number;
  redeemed_vouchers: number;
}
