'use client';

import { setTokenStorage, setApiUrl, type TokenStorage } from '@pulsepass/api-client';

const ACCESS_TOKEN_KEY = 'pulsepass_access_token';
const REFRESH_TOKEN_KEY = 'pulsepass_refresh_token';

const localStorageStorage: TokenStorage = {
  async getAccessToken() {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken() {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(REFRESH_TOKEN_KEY);
  },
  async saveTokens(accessToken: string, refreshToken: string) {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    window.localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    // Mirror access token in a cookie so the Edge middleware can read it.
    document.cookie = `${ACCESS_TOKEN_KEY}=${accessToken}; path=/; SameSite=Lax`;
  },
  async clearTokens() {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(ACCESS_TOKEN_KEY);
    window.localStorage.removeItem(REFRESH_TOKEN_KEY);
    document.cookie = `${ACCESS_TOKEN_KEY}=; path=/; max-age=0`;
  },
};

setApiUrl(process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000');
setTokenStorage(localStorageStorage);
