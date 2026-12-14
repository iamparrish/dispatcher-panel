import { tryStaticFallback } from './staticFallback';

const API_BASE = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const url = path.startsWith('http') ? path : `${API_BASE}${path}`;
  try {
    const response = await fetch(url, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });

    const contentType = response.headers.get('content-type') || '';
    if (!API_BASE && !contentType.includes('application/json')) {
      const staticRes = await tryStaticFallback<T>(path, init);
      if (staticRes !== null) return staticRes;
    }

    const data = contentType.includes('application/json') ? await response.json() : null;

    if (!response.ok) {
      const msg = (data && typeof data.error === 'string' && data.error) || `Request failed (${response.status})`;
      throw new ApiError(msg, response.status);
    }

    return data as T;
  } catch (err) {
    if (!API_BASE && !(err instanceof ApiError)) {
      const staticRes = await tryStaticFallback<T>(path, init);
      if (staticRes !== null) return staticRes;
    }
    throw err;
  }
}
