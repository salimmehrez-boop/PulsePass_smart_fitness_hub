import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
import { register } from '../../lib/auth';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../lib/api';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';
const ERROR = '#ffb4ab';

function PasswordRule({ met, label }: { met: boolean; label: string }) {
  return (
    <View style={[styles.rule, met && styles.ruleMet]}>
      <MaterialIcons
        name={met ? 'check' : 'remove'}
        size={10}
        color={met ? ON_PRIMARY : ON_VARIANT}
      />
      <Text style={[styles.ruleText, met && styles.ruleTextMet]}>{label}</Text>
    </View>
  );
}

export default function RegisterScreen() {
  const router = useRouter();
  const { invitation } = useLocalSearchParams<{ invitation?: string }>();
  const { loginSuccess } = useAuthStore();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [firstNameFocused, setFirstNameFocused] = useState(false);
  const [lastNameFocused, setLastNameFocused] = useState(false);
  const [emailFocused, setEmailFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);

  const ruleLength = password.length >= 8;
  const ruleUpper = /[A-Z]/.test(password);
  const ruleDigit = /[0-9]/.test(password);

  function validatePassword(value: string): string | null {
    if (value.length < 8) return 'Le mot de passe doit faire au moins 8 caractères.';
    if (!/[A-Z]/.test(value)) return 'Le mot de passe doit contenir une majuscule.';
    if (!/[0-9]/.test(value)) return 'Le mot de passe doit contenir un chiffre.';
    return null;
  }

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
  }

  async function handleRegister() {
    setError(null);
    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }
    setIsLoading(true);
    try {
      if (!invitation) {
        setError("Ouvrez le lien d'invitation envoyé par votre entreprise.");
        return;
      }
      const tokens = await register({
        email,
        password,
        firstName,
        lastName,
        invitationToken: invitation,
      });
      await finishAuth(tokens);
      router.replace('/verify-email');
    } catch {
      setError("Impossible de créer le compte. L'email est peut-être déjà utilisé.");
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
        {/* Brand */}
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <MaterialIcons name="bolt" size={32} color={ON_PRIMARY} />
          </View>
          <Text style={styles.logoText}>PULSEPASS</Text>
          <Text style={styles.tagline}>Votre avantage fitness entreprise.</Text>
        </View>

        {/* Form card */}
        <View style={styles.card}>
          <Text style={styles.formTitle}>Activer mon invitation</Text>

          {!invitation && (
            <View style={styles.errorBanner}>
              <MaterialIcons name="business" size={15} color={ERROR} />
              <Text style={styles.errorText}>
                L'inscription est réservée aux employés invités par leur entreprise.
              </Text>
            </View>
          )}

          {/* Prénom */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>PRÉNOM</Text>
            <View style={[styles.inputWrap, firstNameFocused && styles.inputWrapFocused]}>
              <MaterialIcons name="person" size={18} color={firstNameFocused ? LIME : ON_VARIANT} />
              <TextInput
                style={styles.input}
                placeholder="Prénom"
                placeholderTextColor={ON_VARIANT}
                autoComplete="name"
                returnKeyType="next"
                value={firstName}
                onChangeText={setFirstName}
                onFocus={() => setFirstNameFocused(true)}
                onBlur={() => setFirstNameFocused(false)}
              />
            </View>
          </View>

          {/* Nom */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>NOM</Text>
            <View style={[styles.inputWrap, lastNameFocused && styles.inputWrapFocused]}>
              <MaterialIcons name="badge" size={18} color={lastNameFocused ? LIME : ON_VARIANT} />
              <TextInput
                style={styles.input}
                placeholder="Nom de famille"
                placeholderTextColor={ON_VARIANT}
                autoComplete="family-name"
                returnKeyType="next"
                value={lastName}
                onChangeText={setLastName}
                onFocus={() => setLastNameFocused(true)}
                onBlur={() => setLastNameFocused(false)}
              />
            </View>
          </View>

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
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={handleRegister}
                value={password}
                onChangeText={setPassword}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(v => !v)}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Masquer' : 'Afficher'}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialIcons
                  name={showPassword ? 'visibility-off' : 'visibility'}
                  size={18}
                  color={ON_VARIANT}
                />
              </TouchableOpacity>
            </View>
            {password.length > 0 && (
              <View style={styles.rulesRow}>
                <PasswordRule met={ruleLength} label="8 caractères" />
                <PasswordRule met={ruleUpper} label="Majuscule" />
                <PasswordRule met={ruleDigit} label="Chiffre" />
              </View>
            )}
          </View>

          {error && (
            <View style={styles.errorBanner}>
              <MaterialIcons name="error-outline" size={15} color={ERROR} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            title="S'inscrire"
            onPress={handleRegister}
            loading={isLoading}
            disabled={!invitation || !email || !password || !firstName}
            style={styles.submitBtn}
          />
        </View>

        <View style={styles.loginRow}>
          <Text style={styles.loginPrompt}>Déjà un compte ?</Text>
          <TouchableOpacity onPress={() => router.push('/login')} accessibilityRole="link">
            <Text style={styles.loginLink}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: BG },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    gap: 24,
    paddingTop: 60,
    paddingBottom: 40,
  },
  brand: { alignItems: 'center', gap: 8, marginBottom: 8 },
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
  tagline: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT, letterSpacing: 0.3 },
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
  fieldGroup: { gap: 6 },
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
  input: { flex: 1, fontFamily: 'Inter', fontSize: 15, color: ON_SURFACE },
  rulesRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', marginTop: 4 },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: SURFACE_HIGH,
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  ruleMet: { backgroundColor: LIME },
  ruleText: { fontFamily: 'JetBrains Mono', fontSize: 9, color: ON_VARIANT, letterSpacing: 0.3 },
  ruleTextMet: { color: ON_PRIMARY, fontWeight: '700' },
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
  errorText: { flex: 1, fontFamily: 'Inter', fontSize: 13, color: ERROR },
  submitBtn: { marginTop: 4, borderRadius: 14 },
  loginRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6 },
  loginPrompt: { fontFamily: 'Inter', fontSize: 14, color: ON_VARIANT },
  loginLink: { fontFamily: 'Montserrat', fontSize: 14, fontWeight: '700', color: LIME },
});
