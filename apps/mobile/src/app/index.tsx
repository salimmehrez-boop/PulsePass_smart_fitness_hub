import { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Platform,
} from 'react-native';
import { useGoogleAuth, type OAuthTokens } from '../hooks/useGoogleAuth';
import { useAuthStore } from '../stores/auth';
import { api } from '../lib/api';
const PRIMARY = '#c3f400';
const ON_PRIMARY = '#1a2400';
const BG = '#031427';
const SURFACE_LOW = '#0b1c30';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

export default function WelcomeScreen() {
  const router = useRouter();
  const { loginSuccess } = useAuthStore();
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  async function finishAuth(tokens: OAuthTokens) {
    setIsLoading(true);
    try {
      const user = (await api.get('/users/me')) as {
        id: string;
        email: string;
        firstName: string | null;
        lastName: string | null;
        role: string;
      };
      loginSuccess(tokens, user);
      router.replace('/(tabs)');
    } catch {
      setError('Impossible de finaliser la connexion.');
    } finally {
      setIsLoading(false);
    }
  }

  const { promptAsync: googlePrompt } = useGoogleAuth(finishAuth, setError);

  return (
    <View style={styles.container}>
      {/* Background gradient overlay */}
      <View style={styles.bgOverlay} />

      {/* Header */}
      <View style={styles.topBar}>
        <View style={styles.logoRow}>
          <View style={styles.logoIcon}>
            <Text style={styles.logoIconText}>⚡</Text>
          </View>
          <Text style={styles.logoText}>PulsePass</Text>
        </View>
        <TouchableOpacity style={styles.langBtn}>
          <Text style={styles.langText}>FR</Text>
        </TouchableOpacity>
      </View>

      {/* Hero content */}
      <View style={styles.hero}>
        <Text style={styles.heroLabel}>VOTRE PERFORMANCE. NOTRE PASS.</Text>
        <Text style={styles.heroTitle}>
          Accédez aux{'\n'}meilleures espaces de{'\n'}fitness en un clin d'œil.
        </Text>
      </View>

      {/* Actions */}
      <View style={styles.actions}>
        {error && (
          <Text style={styles.errorText}>{error}</Text>
        )}

        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() => router.push('/register')}
          activeOpacity={0.85}
        >
          <Text style={styles.primaryBtnText}>Commencer →</Text>
        </TouchableOpacity>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OU SE CONNECTER AVEC</Text>
          <View style={styles.dividerLine} />
        </View>

        <TouchableOpacity
          style={styles.socialBtn}
          onPress={() => googlePrompt()}
          disabled={isLoading}
          activeOpacity={0.85}
        >
          <Text style={styles.socialBtnIcon}>G</Text>
          <Text style={styles.socialBtnText}>Connexion via Google</Text>
        </TouchableOpacity>

        {Platform.OS === 'ios' && (
          <TouchableOpacity
            style={styles.socialBtn}
            onPress={() => router.push('/login')}
            activeOpacity={0.85}
          >
            <Text style={styles.socialBtnIcon}></Text>
            <Text style={styles.socialBtnText}>Connexion via Apple</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.socialBtn}
          onPress={() => router.push('/login')}
          activeOpacity={0.85}
        >
          <Text style={styles.socialBtnIcon}>f</Text>
          <Text style={styles.socialBtnText}>Connexion via Facebook</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.loginLink}
          onPress={() => router.push('/login')}
        >
          <Text style={styles.loginLinkText}>
            Vous avez déjà un compte ?{' '}
            <Text style={styles.loginLinkAccent}>Se connecter</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
    justifyContent: 'space-between',
    paddingTop: 56,
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  bgOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: BG,
    opacity: 0.92,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  logoIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: PRIMARY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoIconText: {
    fontSize: 16,
    color: ON_PRIMARY,
  },
  logoText: {
    fontFamily: 'Montserrat',
    fontSize: 20,
    fontWeight: '800',
    color: ON_SURFACE,
    letterSpacing: 0.5,
  },
  langBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: SURFACE_LOW,
  },
  langText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 12,
    fontWeight: '600',
    color: ON_VARIANT,
    letterSpacing: 1,
  },
  hero: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 40,
    gap: 12,
  },
  heroLabel: {
    fontFamily: 'JetBrains Mono',
    fontSize: 11,
    fontWeight: '600',
    color: PRIMARY,
    letterSpacing: 2,
  },
  heroTitle: {
    fontFamily: 'Montserrat',
    fontSize: 28,
    fontWeight: '700',
    color: ON_SURFACE,
    lineHeight: 38,
  },
  actions: {
    gap: 12,
  },
  errorText: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: '#ffb4ab',
    textAlign: 'center',
  },
  primaryBtn: {
    backgroundColor: PRIMARY,
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Montserrat',
    fontSize: 16,
    fontWeight: '700',
    color: ON_PRIMARY,
    letterSpacing: 0.5,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginVertical: 4,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#1b2b3f',
  },
  dividerText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 9,
    fontWeight: '600',
    color: ON_VARIANT,
    letterSpacing: 1.5,
  },
  socialBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#1b2b3f',
    backgroundColor: '#0b1c30',
  },
  socialBtnIcon: {
    fontFamily: 'Montserrat',
    fontSize: 16,
    fontWeight: '700',
    color: ON_SURFACE,
    width: 20,
    textAlign: 'center',
  },
  socialBtnText: {
    fontFamily: 'Inter',
    fontSize: 14,
    fontWeight: '500',
    color: ON_SURFACE,
  },
  loginLink: {
    alignItems: 'center',
    paddingTop: 4,
  },
  loginLinkText: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: ON_VARIANT,
  },
  loginLinkAccent: {
    color: PRIMARY,
    fontWeight: '600',
  },
});
