import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Button, kineticTokens } from '@pulsepass/ui';
import { resetPassword } from '../../lib/auth';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';
const ERROR = '#ffb4ab';
const SUCCESS = '#57f287';

function PasswordRule({ met, label }: { met: boolean; label: string }) {
  return (
    <View style={[styles.rule, met && styles.ruleMet]}>
      <MaterialIcons name={met ? 'check' : 'remove'} size={10} color={met ? ON_PRIMARY : ON_VARIANT} />
      <Text style={[styles.ruleText, met && styles.ruleTextMet]}>{label}</Text>
    </View>
  );
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [confirmFocused, setConfirmFocused] = useState(false);

  const ruleLength = password.length >= 8;
  const ruleUpper = /[A-Z]/.test(password);
  const ruleDigit = /[0-9]/.test(password);

  useEffect(() => {
    if (!token) setError('Lien de réinitialisation invalide ou manquant.');
  }, [token]);

  function validatePassword(value: string): string | null {
    if (value.length < 8) return 'Le mot de passe doit faire au moins 8 caractères.';
    if (!/[A-Z]/.test(value)) return 'Le mot de passe doit contenir une majuscule.';
    if (!/[0-9]/.test(value)) return 'Le mot de passe doit contenir un chiffre.';
    return null;
  }

  async function handleSubmit() {
    setError(null);
    setMessage(null);
    if (!token) { setError('Lien de réinitialisation invalide.'); return; }
    const passwordError = validatePassword(password);
    if (passwordError) { setError(passwordError); return; }
    if (password !== confirmPassword) { setError('Les mots de passe ne correspondent pas.'); return; }
    setIsLoading(true);
    try {
      const result = await resetPassword({ token, password });
      if (result.success) {
        setMessage('Mot de passe réinitialisé avec succès !');
        setTimeout(() => router.replace('/login'), 1500);
      } else {
        setError(result.message);
      }
    } catch {
      setError('Impossible de réinitialiser le mot de passe.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Brand */}
        <View style={styles.brand}>
          <View style={styles.logoMark}>
            <MaterialIcons name="lock-reset" size={28} color={ON_PRIMARY} />
          </View>
          <Text style={styles.logoText}>PULSEPASS</Text>
          <Text style={styles.tagline}>Nouveau mot de passe</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.formTitle}>Réinitialisation</Text>
          <Text style={styles.subtitle}>Choisis un mot de passe sécurisé.</Text>

          {/* New password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>NOUVEAU MOT DE PASSE</Text>
            <View style={[styles.inputWrap, passwordFocused && styles.inputWrapFocused]}>
              <MaterialIcons name="lock" size={18} color={passwordFocused ? LIME : ON_VARIANT} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={ON_VARIANT}
                secureTextEntry={!showPassword}
                autoComplete="new-password"
                returnKeyType="next"
                value={password}
                onChangeText={setPassword}
                onFocus={() => setPasswordFocused(true)}
                onBlur={() => setPasswordFocused(false)}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(v => !v)}
                accessibilityRole="button"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialIcons name={showPassword ? 'visibility-off' : 'visibility'} size={18} color={ON_VARIANT} />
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

          {/* Confirm password */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>CONFIRMER</Text>
            <View style={[styles.inputWrap, confirmFocused && styles.inputWrapFocused]}>
              <MaterialIcons name="lock" size={18} color={confirmFocused ? LIME : ON_VARIANT} />
              <TextInput
                style={styles.input}
                placeholder="••••••••"
                placeholderTextColor={ON_VARIANT}
                secureTextEntry={!showConfirm}
                autoComplete="new-password"
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                onFocus={() => setConfirmFocused(true)}
                onBlur={() => setConfirmFocused(false)}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm(v => !v)}
                accessibilityRole="button"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <MaterialIcons name={showConfirm ? 'visibility-off' : 'visibility'} size={18} color={ON_VARIANT} />
              </TouchableOpacity>
            </View>
          </View>

          {message && (
            <View style={styles.successBanner}>
              <MaterialIcons name="check-circle" size={15} color={SUCCESS} />
              <Text style={styles.successText}>{message}</Text>
            </View>
          )}

          {error && (
            <View style={styles.errorBanner}>
              <MaterialIcons name="error-outline" size={15} color={ERROR} />
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <Button
            title="Réinitialiser"
            onPress={handleSubmit}
            loading={isLoading}
            disabled={!password || !confirmPassword || !token}
            style={styles.submitBtn}
          />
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
    paddingTop: 80,
    paddingBottom: 40,
  },
  brand: { alignItems: 'center', gap: 8, marginBottom: 8 },
  logoMark: {
    width: 64,
    height: 64,
    borderRadius: 32,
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
  tagline: { fontFamily: 'Inter', fontSize: 13, color: ON_VARIANT },
  card: {
    backgroundColor: SURFACE,
    borderRadius: 20,
    padding: 24,
    gap: 16,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  formTitle: { fontFamily: 'Montserrat', fontSize: 20, fontWeight: '800', color: ON_SURFACE },
  subtitle: { fontFamily: 'Inter', fontSize: 14, color: ON_VARIANT, lineHeight: 20, marginTop: -4 },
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
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#0a2a1a',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#1a5a30',
  },
  successText: { flex: 1, fontFamily: 'Inter', fontSize: 13, color: SUCCESS },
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
  submitBtn: { borderRadius: 14 },
});
