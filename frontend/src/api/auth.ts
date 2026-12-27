import type { AuthTokenResponse, Student, UserRole } from '../types';
import { apiRequest } from './client';

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  campus?: string;
  campus_id?: number;
  accepted_terms: boolean;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export function getHomeRouteForRole(role: UserRole | undefined): string {
  if (role === 'super_admin') return '/admin';
  if (role === 'union_manager') return '/union';
  return '/portal';
}

export function registerStudent(payload: RegisterPayload): Promise<AuthTokenResponse> {
  return apiRequest<AuthTokenResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function loginStudent(payload: LoginPayload): Promise<AuthTokenResponse> {
  return apiRequest<AuthTokenResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function logoutStudent(): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/logout', {
    method: 'POST',
  });
}

export function fetchCurrentStudent(): Promise<Student> {
  return apiRequest<Student>('/auth/me');
}

export function updateOwnProfile(full_name: string): Promise<Student> {
  return apiRequest<Student>('/auth/me', {
    method: 'PATCH',
    body: JSON.stringify({ full_name }),
  });
}

export function changeOwnPassword(
  current_password: string,
  new_password: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ current_password, new_password }),
  });
}

export function deleteOwnAccount(
  current_password: string,
): Promise<{ message: string }> {
  return apiRequest<{ message: string }>('/users/me', {
    method: 'DELETE',
    body: JSON.stringify({ current_password }),
  });
}
