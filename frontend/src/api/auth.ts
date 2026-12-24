import type { AuthTokenResponse, Student } from '../types';
import { apiRequest } from './client';

export interface RegisterPayload {
  full_name: string;
  email: string;
  password: string;
  campus: string;
}

export interface LoginPayload {
  email: string;
  password: string;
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
