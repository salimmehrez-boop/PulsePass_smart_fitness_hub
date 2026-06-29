import {
  setTokenStorage,
  setApiUrl,
  api,
  getHealth,
  type TokenStorage,
} from '@pulsepass/api-client';
import * as SecureStore from 'expo-secure-store';

const ACCESS_TOKEN_KEY = 'pulsepass_access_token';
const REFRESH_TOKEN_KEY = 'pulsepass_refresh_token';

const expoStorage: TokenStorage = {
  async getAccessToken() {
    return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
  },
  async getRefreshToken() {
    return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
  },
  async saveTokens(accessToken: string, refreshToken: string) {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_TOKEN_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },
  async clearTokens() {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
      SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    ]);
  },
};

setApiUrl(process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000');
setTokenStorage(expoStorage);

export { api, getHealth };
