export type UserRole = 'student' | 'union_manager' | 'super_admin';

export type CampaignStatus = 'Collecting Demand' | 'Qualified' | 'Researching';

export type VoucherStatus = 'active' | 'redeemed' | 'revoked' | 'expired';

export interface Campus {
  id: number;
  name: string;
  code: string;
  primary_color: string;
  secondary_color: string;
  banner_title: string;
  banner_subtitle: string;
  banner_image_url: string | null;
  is_active: boolean;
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
  is_active: boolean;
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
  campus_id: number;
  author_id: number | null;
  title: string;
  body: string;
  tag: string;
  pinned: boolean;
  image_url: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface CampusEvent {
  id: number;
  campus_id: number;
  title: string;
  description: string;
  date_text: string;
  location: string;
  image_url: string | null;
  created_at: string;
}

export interface Benefit {
  id: number;
  title: string;
  merchant_name: string;
  category: string;
  discount_label: string;
  price: number;
  original_price: number;
  description: string;
  image_url: string | null;
  campus_id: number | null;
  campus_name: string | null;
  max_claims: number | null;
  max_per_user: number;
  claimed_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface VoucherRedemption {
  id: number;
  user_id: number;
  student_name: string;
  student_email: string;
  student_campus: string;
  benefit_id: number;
  benefit_title: string;
  merchant_name: string;
  discount_label: string;
  price: number;
  original_price: number;
  benefit_image_url: string | null;
  expires_at: string | null;
  order_code: string;
  qr_token: string;
  status: VoucherStatus;
  revoke_reason: string | null;
  created_at: string;
  redeemed_at: string | null;
  redeemed_by_id: number | null;
}

export interface VoucherVerifyResponse {
  valid: boolean;
  message: string;
  redemption: VoucherRedemption | null;
}

export interface CampusStatsItem {
  campus_id: number;
  campus_name: string;
  code: string;
  primary_color: string;
  is_active: boolean;
  student_count: number;
  voucher_count: number;
  redeemed_count: number;
}

export interface AdminOverview {
  total_users: number;
  active_users: number;
  total_campuses: number;
  active_campuses: number;
  total_campaigns: number;
  total_demands: number;
  total_benefits: number;
  total_redemptions: number;
  redeemed_vouchers: number;
  revoked_vouchers: number;
  campus_breakdown: CampusStatsItem[];
}

export interface AuditLogItem {
  id: number;
  actor_id: number | null;
  actor_email: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: string;
  created_at: string;
}

export interface AuditLogPage {
  items: AuditLogItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface PublicStats {
  active_campuses: number;
  active_campaigns: number;
  active_benefits: number;
  registered_students: number;
  total_demand_requests: number;
  total_vouchers_claimed: number;
}

export interface UnionStats {
  campus_id: number;
  campus_name: string;
  student_count: number;
  announcements_count: number;
  events_count: number;
  local_benefits_count: number;
  active_vouchers_count: number;
  redeemed_vouchers_count: number;
  total_vouchers_count: number;
}
