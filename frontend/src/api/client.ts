const ENV_API_URL = (import.meta.env.VITE_API_URL || '').trim();
export const API_ROOT = (
  ENV_API_URL || (import.meta.env.DEV ? '' : 'http://localhost:8000')
).replace(/\/+$/, '');

export const API_BASE_URL = API_ROOT
  ? API_ROOT.endsWith('/api/v1')
    ? API_ROOT
    : `${API_ROOT}/api/v1`
  : '/api/v1';

export const AUTH_TOKEN_KEY = 'student_power_access_token';

const COLD_START_STATUSES = new Set([502, 503, 504]);
const RETRY_DELAYS_MS = [900, 1800];

type WakingListener = (isWaking: boolean) => void;
type UnauthorizedListener = () => void;

const wakingListeners = new Set<WakingListener>();
const unauthorizedListeners = new Set<UnauthorizedListener>();
let activeWakeCount = 0;

function emitWakingState(): void {
  const waking = activeWakeCount > 0;
  wakingListeners.forEach((cb) => cb(waking));
}

export function subscribeServerWaking(listener: WakingListener): () => void {
  wakingListeners.add(listener);
  listener(activeWakeCount > 0);
  return () => {
    wakingListeners.delete(listener);
  };
}

export function subscribeUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

function triggerUnauthorized(): void {
  setStoredToken(null);
  unauthorizedListeners.forEach((cb) => cb());
}

export function resolveMediaUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    if (!API_ROOT) return trimmed;
    const originRoot = API_ROOT.endsWith('/api/v1')
      ? API_ROOT.slice(0, -'/api/v1'.length)
      : API_ROOT;
    return `${originRoot}${trimmed}`;
  }
  return trimmed;
}

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(AUTH_TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(AUTH_TOKEN_KEY);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export async function fetchWithColdStartRetry(
  url: string,
  options: RequestInit = {},
): Promise<Response> {
  let markedWaking = false;

  try {
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      try {
        const res = await fetch(url, options);
        if (COLD_START_STATUSES.has(res.status) && attempt < RETRY_DELAYS_MS.length) {
          if (!markedWaking) {
            markedWaking = true;
            activeWakeCount += 1;
            emitWakingState();
          }
          await sleep(RETRY_DELAYS_MS[attempt]);
          continue;
        }
        return res;
      } catch (err) {
        if (attempt < RETRY_DELAYS_MS.length) {
          if (!markedWaking) {
            markedWaking = true;
            activeWakeCount += 1;
            emitWakingState();
          }
          await sleep(RETRY_DELAYS_MS[attempt]);
          continue;
        }
        throw err;
      }
    }
    throw new Error('Retry loop exhausted');
  } finally {
    if (markedWaking) {
      activeWakeCount = Math.max(0, activeWakeCount - 1);
      emitWakingState();
    }
  }
}

export interface ApiRequestOptions extends RequestInit {
  campusId?: number | null;
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { campusId, ...fetchOptions } = options;
  const token = getStoredToken();
  const headers = new Headers(fetchOptions.headers);

  if (
    fetchOptions.body &&
    !(fetchOptions.body instanceof FormData) &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (campusId !== undefined && campusId !== null && !headers.has('X-Campus-Id')) {
    headers.set('X-Campus-Id', String(campusId));
  }

  let response: Response;
  try {
    response = await fetchWithColdStartRetry(`${API_BASE_URL}${path}`, {
      ...fetchOptions,
      headers,
    });
  } catch {
    throw new ApiError(
      'השרת עדיין מתעורר או שאינו זמין כרגע. אנא נסו שוב בעוד מספר שניות.',
      0,
    );
  }

  let data: unknown = null;
  const contentLength = response.headers.get('content-length');
  if (response.status !== 204 && response.status !== 205 && contentLength !== '0') {
    const rawText = await response.text();
    const trimmed = rawText.trim();
    if (trimmed.length > 0) {
      try {
        data = JSON.parse(trimmed);
      } catch {
        data = null;
      }
    }
  }

  if (response.status === 401) {
    const isAuthAttempt =
      path.startsWith('/auth/login') || path.startsWith('/auth/register');
    if (token && !isAuthAttempt) {
      triggerUnauthorized();
      throw new ApiError('פג תוקף החיבור, אנא התחבר/י מחדש', 401);
    }
  }

  if (!response.ok) {
    let message = 'הפעולה נכשלה, נסה שוב';
    if (data && typeof data === 'object' && 'detail' in data) {
      const detail = (data as { detail?: unknown }).detail;
      if (typeof detail === 'string' && detail.trim()) {
        message = detail;
      } else if (Array.isArray(detail) && detail.length > 0) {
        const joined = detail
          .map((item: { msg?: string }) => item?.msg || '')
          .filter(Boolean)
          .join(' • ');
        if (joined) message = joined;
      }
    }
    throw new ApiError(message, response.status);
  }

  return data as T;
}
