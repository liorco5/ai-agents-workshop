import type {
  AdminOverview,
  Announcement,
  AuditLogPage,
  Benefit,
  Campaign,
  CampaignStatus,
  Campus,
  CampusEvent,
  PublicStats,
  Student,
  UnionStats,
  UserRole,
  VoucherRedemption,
  VoucherStatus,
  VoucherVerifyResponse,
} from '../types';
import {
  API_BASE_URL,
  apiRequest,
  fetchWithColdStartRetry,
  getStoredToken,
} from './client';

// --- Media Upload ---
export async function uploadMediaImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('file', file);

  const token = getStoredToken();
  const res = await fetchWithColdStartRetry(`${API_BASE_URL}/media/upload`, {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: formData,
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      (data && typeof data.detail === 'string' && data.detail) ||
        'שגיאה בהעלאת התמונה',
    );
  }
  return data.url as string;
}

// --- Campuses ---
export function listCampuses(includeInactive = false): Promise<Campus[]> {
  const qs = includeInactive ? '?include_inactive=true' : '';
  return apiRequest<Campus[]>(`/campuses${qs}`);
}

export function createCampus(payload: {
  name: string;
  code: string;
  primary_color: string;
  secondary_color: string;
  banner_title: string;
  banner_subtitle: string;
  banner_image_url?: string;
}): Promise<Campus> {
  return apiRequest<Campus>('/campuses', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateCampus(
  campusId: number,
  payload: Partial<{
    name: string;
    code: string;
    primary_color: string;
    secondary_color: string;
    banner_title: string;
    banner_subtitle: string;
    banner_image_url: string | null;
    is_active: boolean;
  }>,
): Promise<Campus> {
  return apiRequest<Campus>(`/campuses/${campusId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteCampusSafe(
  campusId: number,
  confirmName: string,
): Promise<void> {
  const params = new URLSearchParams({ confirm_name: confirmName });
  return apiRequest<void>(`/campuses/${campusId}?${params.toString()}`, {
    method: 'DELETE',
  });
}

// --- Announcements ---
export function listAnnouncements(campusId?: number): Promise<Announcement[]> {
  const qs = campusId ? `?campus_id=${campusId}` : '';
  return apiRequest<Announcement[]>(`/announcements${qs}`);
}

export function createAnnouncement(payload: {
  title: string;
  body: string;
  tag: string;
  pinned?: boolean;
  image_url?: string;
  campus_id?: number;
}): Promise<Announcement> {
  return apiRequest<Announcement>('/announcements', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAnnouncement(
  id: number,
  payload: Partial<{
    title: string;
    body: string;
    tag: string;
    pinned: boolean;
    image_url: string | null;
  }>,
): Promise<Announcement> {
  return apiRequest<Announcement>(`/announcements/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteAnnouncement(id: number): Promise<void> {
  return apiRequest<void>(`/announcements/${id}`, { method: 'DELETE' });
}

// --- Events ---
export function listEvents(campusId?: number): Promise<CampusEvent[]> {
  const qs = campusId ? `?campus_id=${campusId}` : '';
  return apiRequest<CampusEvent[]>(`/events${qs}`);
}

export function createEvent(payload: {
  title: string;
  description?: string;
  date_text: string;
  location: string;
  image_url?: string;
  campus_id?: number;
}): Promise<CampusEvent> {
  return apiRequest<CampusEvent>('/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEvent(
  id: number,
  payload: Partial<{
    title: string;
    description: string;
    date_text: string;
    location: string;
    image_url: string | null;
  }>,
): Promise<CampusEvent> {
  return apiRequest<CampusEvent>(`/events/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(id: number): Promise<void> {
  return apiRequest<void>(`/events/${id}`, { method: 'DELETE' });
}

// --- Benefits & QR Vouchers ---
export function listBenefits(
  campusId?: number,
  includeInactive = false,
): Promise<Benefit[]> {
  const params = new URLSearchParams();
  if (campusId !== undefined) params.set('campus_id', String(campusId));
  if (includeInactive) params.set('include_inactive', 'true');
  const qs = params.toString();
  return apiRequest<Benefit[]>(qs ? `/benefits?${qs}` : '/benefits');
}

export function createBenefit(payload: {
  title: string;
  merchant_name: string;
  category?: string;
  discount_label: string;
  price: number;
  original_price: number;
  description: string;
  image_url?: string;
  campus_id?: number | null;
  max_claims?: number | null;
  max_per_user?: number;
  expires_at?: string | null;
}): Promise<Benefit> {
  return apiRequest<Benefit>('/benefits', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateBenefit(
  id: number,
  payload: Partial<{
    title: string;
    merchant_name: string;
    category: string;
    discount_label: string;
    price: number;
    original_price: number;
    description: string;
    image_url: string | null;
    campus_id: number | null;
    max_claims: number | null;
    max_per_user: number;
    expires_at: string | null;
    is_active: boolean;
  }>,
): Promise<Benefit> {
  return apiRequest<Benefit>(`/benefits/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function deleteBenefit(id: number): Promise<void> {
  return apiRequest<void>(`/benefits/${id}`, { method: 'DELETE' });
}

export function claimBenefit(benefitId: number): Promise<VoucherRedemption> {
  return apiRequest<VoucherRedemption>(`/benefits/${benefitId}/claim`, {
    method: 'POST',
  });
}

export function listMyRedemptions(): Promise<VoucherRedemption[]> {
  return apiRequest<VoucherRedemption[]>('/redemptions/my');
}

export function listRedemptions(filters?: {
  q?: string;
  status?: VoucherStatus | '';
}): Promise<VoucherRedemption[]> {
  const params = new URLSearchParams();
  if (filters?.q?.trim()) params.set('q', filters.q.trim());
  if (filters?.status) params.set('status', filters.status);
  const qs = params.toString();
  return apiRequest<VoucherRedemption[]>(qs ? `/redemptions?${qs}` : '/redemptions');
}

export function verifyVoucher(payload: {
  order_code?: string;
  qr_token?: string;
  mark_redeemed?: boolean;
}): Promise<VoucherVerifyResponse> {
  return apiRequest<VoucherVerifyResponse>('/redemptions/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function revokeVoucher(
  redemptionId: number,
  reason: string,
): Promise<VoucherRedemption> {
  return apiRequest<VoucherRedemption>(`/redemptions/${redemptionId}/revoke`, {
    method: 'POST',
    body: JSON.stringify({ reason }),
  });
}

// --- Campaigns Moderation (Super Admin) ---
export function adminUpdateCampaign(
  id: number,
  payload: Partial<{
    title: string;
    category: string;
    location: string;
    target_budget: number;
    target_threshold: number;
    status: CampaignStatus;
    description: string | null;
  }>,
): Promise<Campaign> {
  return apiRequest<Campaign>(`/campaigns/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function adminDeleteCampaign(id: number): Promise<void> {
  return apiRequest<void>(`/campaigns/${id}`, { method: 'DELETE' });
}

// --- Super Admin Users & Audit Log ---
export function listAllUsers(filters?: {
  q?: string;
  role?: UserRole | '';
  campus_id?: number | '';
  is_active?: boolean | '';
}): Promise<Student[]> {
  const params = new URLSearchParams();
  if (filters?.q?.trim()) params.set('q', filters.q.trim());
  if (filters?.role) params.set('role', filters.role);
  if (filters?.campus_id) params.set('campus_id', String(filters.campus_id));
  if (typeof filters?.is_active === 'boolean') {
    params.set('is_active', String(filters.is_active));
  }
  const qs = params.toString();
  return apiRequest<Student[]>(qs ? `/users?${qs}` : '/users');
}

export function updateUserRole(
  userId: number,
  payload: { role: UserRole; campus_id?: number },
): Promise<Student> {
  return apiRequest<Student>(`/users/${userId}/role`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

export function updateUserStatus(
  userId: number,
  is_active: boolean,
): Promise<Student> {
  return apiRequest<Student>(`/users/${userId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ is_active }),
  });
}

export function deleteUser(userId: number): Promise<void> {
  return apiRequest<void>(`/users/${userId}`, { method: 'DELETE' });
}

export function fetchPublicStats(): Promise<PublicStats> {
  return apiRequest<PublicStats>('/public/stats');
}

export function fetchUnionStats(campusId?: number): Promise<UnionStats> {
  const qs = campusId ? `?campus_id=${campusId}` : '';
  return apiRequest<UnionStats>(`/union/stats${qs}`);
}

export function fetchAdminOverview(): Promise<AdminOverview> {
  return apiRequest<AdminOverview>('/admin/stats');
}

export function fetchAuditLogs(params?: {
  page?: number;
  page_size?: number;
  action?: string;
  entity_type?: string;
  actor_email?: string;
}): Promise<AuditLogPage> {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.page_size) qs.set('page_size', String(params.page_size));
  if (params?.action?.trim()) qs.set('action', params.action.trim());
  if (params?.entity_type?.trim()) qs.set('entity_type', params.entity_type.trim());
  if (params?.actor_email?.trim()) qs.set('actor_email', params.actor_email.trim());
  const str = qs.toString();
  return apiRequest<AuditLogPage>(str ? `/admin/audit-logs?${str}` : '/admin/audit-logs');
}

export interface PasswordResetResult {
  user_id: number;
  email: string;
  temporary_password: string;
  message: string;
}

export function resetUserPassword(userId: number): Promise<PasswordResetResult> {
  return apiRequest<PasswordResetResult>(`/users/${userId}/reset-password`, {
    method: 'POST',
  });
}

export async function downloadCsvExport(
  kind: 'campaigns' | 'redemptions',
): Promise<void> {
  const token = getStoredToken();
  const endpoint =
    kind === 'campaigns' ? '/exports/campaigns.csv' : '/exports/redemptions.csv';
  const filename =
    kind === 'campaigns'
      ? 'student-power-campaigns.csv'
      : 'student-power-redemptions.csv';

  const res = await fetchWithColdStartRetry(`${API_BASE_URL}${endpoint}`, {
    method: 'GET',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => null);
    throw new Error(
      (errBody && typeof errBody.detail === 'string' && errBody.detail) ||
        'שגיאה בייצוא קובץ ה-CSV',
    );
  }

  const blob = await res.blob();
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}
