import { apiRequest } from './client';
import type { SiteConfigPayload, SiteConfigResponse } from '../types';

export function fetchSiteConfig(): Promise<SiteConfigResponse> {
  return apiRequest<SiteConfigResponse>('/site-config');
}

export function updateSiteConfig(
  payload: SiteConfigPayload,
): Promise<SiteConfigResponse> {
  return apiRequest<SiteConfigResponse>('/admin/site-config', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function resetSiteConfig(): Promise<SiteConfigResponse> {
  return apiRequest<SiteConfigResponse>('/admin/site-config/reset', {
    method: 'POST',
  });
}
