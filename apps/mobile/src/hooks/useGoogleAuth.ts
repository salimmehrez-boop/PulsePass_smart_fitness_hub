import * as Google from 'expo-auth-session/providers/google';
import { useEffect } from 'react';
import { api } from '../lib/api';

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export function useGoogleAuth(
  onSuccess: (tokens: OAuthTokens) => void,
  onError: (message: string) => void
) {
  const [, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '',
  });

  useEffect(() => {
    if (response?.type === 'success' && response.params.id_token) {
      api
        .post('/auth/oauth', {
          idToken: response.params.id_token,
          provider: 'GOOGLE',
        })
        .then(tokens => onSuccess(tokens as OAuthTokens))
        .catch(err => {
          const message = err instanceof Error ? err.message : 'Google sign-in failed';
          onError(message);
        });
    } else if (response?.type === 'error') {
      onError(response.error?.message ?? 'Google sign-in failed');
    }
  }, [response, onSuccess, onError]);

  return { promptAsync };
}
