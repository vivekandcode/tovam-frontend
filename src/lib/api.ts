import { getAccessToken } from '../features/auth/auth.storage';

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:3000/api')
  .replace(/\/$/, '');

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly fieldErrors?: Record<string, string>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function buildQueryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.set(key, String(value));
    }
  }
  const query = searchParams.toString();
  return query ? `?${query}` : '';
}

interface ErrorResponseBody {
  message?: string | string[];
  errors?: Record<string, string | string[]>;
}

function normalizeFieldErrors(
  errors?: Record<string, string | string[]>,
): Record<string, string> | undefined {
  if (!errors) return undefined;
  const normalized: Record<string, string> = {};
  for (const [field, value] of Object.entries(errors)) {
    normalized[field] = Array.isArray(value) ? value.join(', ') : value;
  }
  return Object.keys(normalized).length > 0 ? normalized : undefined;
}

export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
): Promise<T> {
  if (!path) {
    throw new ApiError('Endpoint URL is not configured yet.', 501);
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const token = getAccessToken();
  const isFormData = init.body instanceof FormData;
  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...init,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });

  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as ErrorResponseBody | null;
    const message = Array.isArray(body?.message)
      ? body.message.join(', ')
      : body?.message ?? `Request failed (${response.status})`;
    throw new ApiError(message, response.status, normalizeFieldErrors(body?.errors));
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
