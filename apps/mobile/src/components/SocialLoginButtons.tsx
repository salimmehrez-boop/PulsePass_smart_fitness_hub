import { useCallback, useState } from 'react';
import { View, StyleSheet, Platform } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { Button, kineticTokens } from '@pulsepass/ui';
import { useGoogleAuth, type OAuthTokens } from '../hooks/useGoogleAuth';
import { api } from '../lib/api';

interface SocialLoginButtonsProps {
  onSuccess: (tokens: OAuthTokens) => void;
  onError: (message: string) => void;
}

export function SocialLoginButtons({ onSuccess, onError }: SocialLoginButtonsProps) {
  const [isAppleLoading, setIsAppleLoading] = useState(false);

  const handleGoogleSuccess = useCallback(
    (tokens: OAuthTokens) => {
      onSuccess(tokens);
    },
    [onSuccess]
  );

  const handleGoogleError = useCallback(
    (message: string) => {
      onError(message);
    },
    [onError]
  );

  const { promptAsync } = useGoogleAuth(handleGoogleSuccess, handleGoogleError);

  async function handleApple() {
    try {
      setIsAppleLoading(true);
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      if (!credential.identityToken) {
        throw new Error('Apple sign-in did not return an identity token.');
      }

      const tokens = (await api.post('/auth/oauth', {
        idToken: credential.identityToken,
        provider: 'APPLE',
      })) as OAuthTokens;

      onSuccess(tokens);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Apple sign-in failed';
      onError(message);
    } finally {
      setIsAppleLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Button title="Continuer avec Google" onPress={() => promptAsync()} variant="secondary" />

      {Platform.OS === 'ios' && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
          cornerRadius={kineticTokens.radius.lg}
          style={[styles.appleButton, isAppleLoading && { opacity: 0.6 }]}
          onPress={handleApple}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: kineticTokens.spacing.md,
  },
  appleButton: {
    width: '100%',
    height: 48,
  },
});
