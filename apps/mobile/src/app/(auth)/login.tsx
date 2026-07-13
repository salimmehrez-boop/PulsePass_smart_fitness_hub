import { useState } from 'react';
import { useRouter } from 'expo-router';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Button, kineticTokens } from '@pulsepass/ui';
import { login } from '../../lib/auth';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../lib/api';
import { SocialLoginButtons } from '../../components/SocialLoginButtons';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';
const ERROR = '#ffb4ab';

export default function LoginScreen() {
  const router = useRouter();
  const { loginSuccess } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  async function finishAuth(tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }) {
    const user = (await api.get('/users/me')) as {
      id: string;
      email: string;
      firstName: string | null;
      lastName: string | null;
      role: string;
    };
    loginSuccess(tokens, user);
    router.replace('/(tabs)');
  }

  async function handleLogin() {
    setError(null);
    setIsLoading(true);
    try {
      const tokens = await login({ email, password });
      await finishAuth(tokens);
    } catch {
      setError('Email ou mot de passe invalide.');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSocialSuccess(tokens: {
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
  }) {
    setError(null);
    setIsLoading(true);
    try {
      await finishAuth(tokens);
    } catch {
      setError('Impossible de finaliser la connexion sociale.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand header */}
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <MaterialIcons name="bolt" size={32} color={ON_PRIMARY} />
          </View>
          <Text style={styles.logoText}>PULSEPASS</Text>
          <Text style={styles.tagline}>Bienvenue, sportif.</Text>
        </View>

        {/* Form card */}
        <View style={styles.card}>
          <Text style={styles.formTitle}>Connexion</Text>

          {/* Email */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>EMAIL</Text>
            <View style={[styles.inputWrap, emailFocused && styles.inputWrapFocused]}>
              <MaterialIcons name="email" size={18} color={emailFocused ? LIME : ON_VARIANT} />
              <TextInput
                style={styles.input}
                placeholder="ton@email.com"
                placeholderTextColor={ON_VARIANT}
                autoCapitalize="none"
                keyboardType="email-address"
                autoComplete="email"
                returnKeyType="next"
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
              />
            </View>
          </View>

          {/* Password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>MOT DE PASSE</Text>
            <View style={[styles.inputWrap, passwordFocused && styles.inputWrapFocused]}>
              <MaterialIcons name="lock" size={18} color={passwordFocused ? LIME : ON_VARIANT} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={ON_VARIANT}
                secureTextEntry={!showPassword}
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(v => !v)}
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'
                }
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialIcons
                  name={showPassword ? 'visibility-off' : 'visibility'}
                  size={18}
                  color={ON_VARIANT}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot password */}
          <TouchableOpacity
            onPress={() => router.push('/forgot-password')}
            style={styles.forgotLink}
            accessibilityRole="link"
          >
            <Text style={styles.forgotText}>Mot de passe oublié ?</Text>
          </TouchableOpacity>

          {error && (
            <View style={styles.errorBanner}>
              <MaterialIcons name="error-outline" size={15} color={ERROR} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            title="Se connecter"
            onPress={handleLogin}
            loading={isLoading}
            disabled={!email || !password}
            style={styles.submitBtn}
          />
        </View>

        {/* Social */}
        <SocialLoginButtons onSuccess={handleSocialSuccess} onError={setError} />

        {/* Corporate access */}
        <View style={styles.registerRow}>
          <Text style={styles.registerPrompt}>
            Nouveau sur PulsePass ? Utilisez le lien d'invitation envoyé par votre entreprise.
          </Text>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: BG,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  brand: {
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  logoMark: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: LIME,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
    elevation: 8,
  },
  logoText: {
    fontFamily: 'Montserrat',
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 4,
    color: ON_SURFACE,
    marginTop: 4,
  },
  tagline: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: ON_VARIANT,
    letterSpacing: 0.3,
  },
  card: {
    backgroundColor: SURFACE,
    borderRadius: 20,
    padding: 24,
    gap: 16,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  formTitle: {
    fontFamily: 'Montserrat',
    fontSize: 20,
    fontWeight: '800',
    color: ON_SURFACE,
    marginBottom: 4,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '700',
    color: ON_VARIANT,
    letterSpacing: 1.5,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: kineticTokens.colors['surface-container-low'],
    borderRadius: 12,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
    minHeight: 52,
  },
  inputWrapFocused: {
    borderColor: LIME,
    shadowColor: LIME,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 2,
  },
  input: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 15,
    color: ON_SURFACE,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    marginTop: -4,
  },
  forgotText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: LIME,
    textDecorationLine: 'underline',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#3d1515',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#7a2929',
  },
  errorText: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 13,
    color: ERROR,
  },
  submitBtn: {
    marginTop: 4,
    borderRadius: 14,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  registerPrompt: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: ON_VARIANT,
  },
  registerLink: {
    fontFamily: 'Montserrat',
    fontSize: 14,
    fontWeight: '700',
    color: LIME,
  },
});
