const ENV_API_URL = (import.meta.env.VITE_API_URL || '').trim();
const API_ROOT = (
  ENV_API_URL || (import.meta.env.DEV ? '' : 'http://localhost:8000')
).replace(/\/+$/, '');

export const API_BASE_URL = API_ROOT
  ? API_ROOT.endsWith('/api/v1')
    ? API_ROOT
    : `${API_ROOT}/api/v1`
  : '/api/v1';

export const AUTH_TOKEN_KEY = 'student_power_access_token';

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

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);

  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError('לא ניתן להתחבר לשרת כרגע. ודאו ששרת ה-API פועל.', 0);
  }

  const contentType = response.headers.get('content-type') || '';
  const isJson = contentType.includes('application/json');
  const data = isJson ? await response.json() : null;

  if (!response.ok) {
    let message = 'אירעה שגיאה בביצוע הבקשה';
    if (data && typeof data === 'object') {
      if (typeof data.detail === 'string') {
        message = data.detail;
      } else if (Array.isArray(data.detail) && data.detail.length > 0) {
        message = data.detail
          .map((item: { msg?: string }) => item.msg || '')
          .filter(Boolean)
          .join(' • ');
      }
    }
    throw new ApiError(message, response.status);
  }

  return data as T;
}
