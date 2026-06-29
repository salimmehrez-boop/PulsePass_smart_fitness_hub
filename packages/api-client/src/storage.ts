export interface TokenStorage {
  getAccessToken(): Promise<string | null>;
  getRefreshToken(): Promise<string | null>;
  saveTokens(accessToken: string, refreshToken: string): Promise<void>;
  clearTokens(): Promise<void>;
}

let storage: TokenStorage | null = null;

export function getTokenStorage(): TokenStorage | null {
  return storage;
}

export function setTokenStorage(s: TokenStorage): void {
  storage = s;
}
