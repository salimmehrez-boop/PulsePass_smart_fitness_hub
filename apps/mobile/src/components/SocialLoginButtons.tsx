import { useCallback, useState } from 'react';
import { View, StyleSheet, Platform, TouchableOpacity, Text } from 'react-native';
import * as AppleAuthentication from 'expo-apple-authentication';
import { kineticTokens } from '@pulsepass/ui';
import { useGoogleAuth, type OAuthTokens } from '../hooks/useGoogleAuth';
import { api } from '../lib/api';

const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

interface SocialLoginButtonsProps {
  onSuccess: (tokens: OAuthTokens) => void;
  onError: (message: string) => void;
}

export function SocialLoginButtons({ onSuccess, onError }: SocialLoginButtonsProps) {
  const [isAppleLoading, setIsAppleLoading] = useState(false);

  const handleGoogleSuccess = useCallback((tokens: OAuthTokens) => { onSuccess(tokens); }, [onSuccess]);
  const handleGoogleError = useCallback((message: string) => { onError(message); }, [onError]);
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
      if (!credential.identityToken) throw new Error('Apple sign-in did not return an identity token.');
      const tokens = (await api.post('/auth/oauth', {
        idToken: credential.identityToken,
        provider: 'APPLE',
      })) as OAuthTokens;
      onSuccess(tokens);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Apple sign-in failed');
    } finally {
      setIsAppleLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      {/* Divider */}
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>OU</Text>
        <View style={styles.dividerLine} />
      </View>

      {/* Google button — neutral style, distinct from primary CTA */}
      <TouchableOpacity style={styles.googleBtn} onPress={() => promptAsync()} activeOpacity={0.8}>
        {/* Google G logo using colored squares */}
        <View style={styles.googleLogo}>
          <Text style={styles.googleLogoText}>G</Text>
        </View>
        <Text style={styles.googleText}>Continuer avec Google</Text>
      </TouchableOpacity>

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
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: SURFACE_HIGH,
  },
  dividerText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '700',
    color: ON_VARIANT,
    letterSpacing: 2,
  },
  googleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    height: 52,
    borderRadius: 14,
    backgroundColor: SURFACE,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  googleLogo: {
    width: 24,
    height: 24,
    borderRadius: 4,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleLogoText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4285F4',
  },
  googleText: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '600',
    color: ON_SURFACE,
  },
  appleButton: {
    width: '100%',
    height: 52,
  },
});
