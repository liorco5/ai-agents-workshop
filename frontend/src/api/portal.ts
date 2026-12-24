import type {
  AdminOverview,
  Announcement,
  Benefit,
  Campus,
  CampusEvent,
  Student,
  UserRole,
  VoucherRedemption,
  VoucherVerifyResponse,
} from '../types';
import { apiRequest } from './client';

// --- Campuses ---
export function listCampuses(): Promise<Campus[]> {
  return apiRequest<Campus[]>('/campuses');
}

export function createCampus(payload: {
  name: string;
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
    primary_color: string;
    secondary_color: string;
    banner_title: string;
    banner_subtitle: string;
    banner_image_url: string | null;
  }>,
): Promise<Campus> {
  return apiRequest<Campus>(`/campuses/${campusId}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}

// --- Announcements (Union Notice Board) ---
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
  discount_label: string;
  price: number;
  original_price: number;
  description: string;
  image_url?: string;
  campus_id?: number | null;
}): Promise<Benefit> {
  return apiRequest<Benefit>('/benefits', {
    method: 'POST',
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

// --- Super Admin ---
export function listAllUsers(): Promise<Student[]> {
  return apiRequest<Student[]>('/users');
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

export function fetchAdminOverview(): Promise<AdminOverview> {
  return apiRequest<AdminOverview>('/admin/overview');
}
