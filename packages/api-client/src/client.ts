import { getTokenStorage } from './storage';
import { ApiError } from './errors';

let defaultApiUrl = 'http://localhost:3000';

export function setApiUrl(url: string): void {
  defaultApiUrl = url;
}

export function getApiUrl(): string {
  return defaultApiUrl;
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const s = getTokenStorage();
  if (!s) return null;

  if (!isRefreshing) {
    isRefreshing = true;
    refreshPromise = (async () => {
      try {
        const refreshToken = await s.getRefreshToken();
        if (!refreshToken) return null;

        const response = await fetch(`${defaultApiUrl}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (!response.ok) {
          await s.clearTokens();
          return null;
        }

        const data = (await response.json()) as {
          accessToken: string;
          refreshToken: string;
        };
        await s.saveTokens(data.accessToken, data.refreshToken);
        return data.accessToken;
      } finally {
        isRefreshing = false;
        refreshPromise = null;
      }
    })();
  }

  return refreshPromise;
}

async function makeRequest(
  path: string,
  options: RequestInit = {},
  retry = true,
): Promise<unknown> {
  const s = getTokenStorage();
  const accessToken = s ? await s.getAccessToken() : null;

  const response = await fetch(`${defaultApiUrl}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...options.headers,
    },
  });

  if (response.status === 401 && retry) {
    const newAccessToken = await refreshAccessToken();
    if (newAccessToken) {
      return makeRequest(path, options, false);
    }
  }

  if (!response.ok) {
    let message = `API error: ${response.status}`;
    try {
      const body = (await response.json()) as { error?: string };
      if (typeof body.error === 'string') {
        message = body.error;
      }
    } catch {
      // Ignore parsing errors.
    }
    throw new ApiError(message, response.status);
  }

  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

export const api = {
  get: (path: string, options?: RequestInit) =>
    makeRequest(path, { ...options, method: 'GET' }),
  post: (path: string, body?: unknown, options?: RequestInit) =>
    makeRequest(path, {
      ...options,
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: (path: string, body?: unknown, options?: RequestInit) =>
    makeRequest(path, {
      ...options,
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: (path: string, options?: RequestInit) =>
    makeRequest(path, { ...options, method: 'DELETE' }),
};

export function getHealth() {
  return api.get('/health') as Promise<{ status: string }>;
}
