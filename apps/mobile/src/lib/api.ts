import { getAccessToken, getRefreshToken, saveTokens, clearTokens } from './secureStorage';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

interface ApiError extends Error {
  status?: number;
}

let isRefreshing = false;
let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshPromise = (async () => {
      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) return null;

        const response = await fetch(`${API_URL}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken }),
        });

        if (!response.ok) {
          await clearTokens();
          return null;
        }

        const data = await response.json();
        await saveTokens(data.accessToken, data.refreshToken);
        return data.accessToken as string;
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
  retry = true
): Promise<unknown> {
  const accessToken = await getAccessToken();

  const response = await fetch(`${API_URL}${path}`, {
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
      // Ignore parsing errors and keep the default message.
    }
    const error: ApiError = new Error(message);
    error.status = response.status;
    throw error;
  }

  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

export const api = {
  get: (path: string, options?: RequestInit) => makeRequest(path, { ...options, method: 'GET' }),
  post: (path: string, body?: unknown, options?: RequestInit) =>
    makeRequest(path, {
      ...options,
      method: 'POST',
      body: body ? JSON.stringify(body) : undefined,
    }),
  patch: (path: string, body?: unknown, options?: RequestInit) =>
    makeRequest(path, {
      ...options,
      method: 'PATCH',
      body: body ? JSON.stringify(body) : undefined,
    }),
  delete: (path: string, options?: RequestInit) =>
    makeRequest(path, { ...options, method: 'DELETE' }),
};

export function getHealth() {
  return api.get('/health');
}
