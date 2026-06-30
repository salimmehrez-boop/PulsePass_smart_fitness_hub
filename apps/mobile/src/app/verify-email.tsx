import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Button, kineticTokens } from '@pulsepass/ui';
import { resendVerificationEmail, verifyEmailToken, getFitnessProfile } from '../lib/auth';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';
const ERROR = '#ffb4ab';
const SUCCESS = '#57f287';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tokenFocused, setTokenFocused] = useState(false);

  async function handleResend() {
    setError(null);
    setMessage(null);
    setIsResending(true);
    try {
      const result = await resendVerificationEmail();
      setMessage(result.message);
    } catch {
      setError("Impossible de renvoyer l'email. Réessaie plus tard.");
    } finally {
      setIsResending(false);
    }
  }

  async function handleVerify() {
    setError(null);
    setMessage(null);
    setIsVerifying(true);
    try {
      const result = await verifyEmailToken(token.trim());
      if (result.success) {
        setMessage('Email vérifié avec succès !');
        setTimeout(async () => {
          try {
            await getFitnessProfile();
            router.replace('/(tabs)');
          } catch {
            router.replace('/onboarding-goals');
          }
        }, 1000);
      } else {
        setError(result.message);
      }
    } catch {
      setError('Lien de vérification invalide ou expiré.');
    } finally {
      setIsVerifying(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Brand + hero */}
        <View style={styles.hero}>
          <View style={styles.logoMark}>
            <MaterialIcons name="mark-email-unread" size={30} color={ON_PRIMARY} />
          </View>
          <Text style={styles.logoText}>PULSEPASS</Text>
          <Text style={styles.headline}>Vérifie ton email</Text>
          <Text style={styles.subtitle}>
            Un lien de vérification t'a été envoyé.{'\n'}
            Saisis le token ci-dessous ou clique sur le lien dans l'email.
          </Text>
        </View>

        <View style={styles.card}>
          {/* Token field */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>TOKEN DE VÉRIFICATION</Text>
            <View style={[styles.inputWrap, tokenFocused && styles.inputWrapFocused]}>
              <MaterialIcons name="key" size={18} color={tokenFocused ? LIME : ON_VARIANT} />
              <TextInput
                style={styles.input}
                placeholder="Colle le token ici"
                placeholderTextColor={ON_VARIANT}
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="done"
                onSubmitEditing={handleVerify}
                value={token}
                onChangeText={setToken}
                onFocus={() => setTokenFocused(true)}
                onBlur={() => setTokenFocused(false)}
              />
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
            title="Vérifier"
            onPress={handleVerify}
            loading={isVerifying}
            disabled={!token.trim()}
            style={styles.submitBtn}
          />

          <Button
            title="Renvoyer l'email"
            onPress={handleResend}
            loading={isResending}
            variant="secondary"
            style={styles.resendBtn}
          />
        </View>

        <TouchableOpacity onPress={() => router.replace('/(tabs)')} style={styles.skipLink} accessibilityRole="link">
          <Text style={styles.skipText}>Passer pour l'instant</Text>
        </TouchableOpacity>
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
  hero: { alignItems: 'center', gap: 12 },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: 36,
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
    fontSize: 18,
    fontWeight: '900',
    letterSpacing: 4,
    color: ON_SURFACE,
  },
  headline: {
    fontFamily: 'Montserrat',
    fontSize: 24,
    fontWeight: '800',
    color: ON_SURFACE,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: ON_VARIANT,
    textAlign: 'center',
    lineHeight: 22,
  },
  card: {
    backgroundColor: SURFACE,
    borderRadius: 20,
    padding: 24,
    gap: 16,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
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
  resendBtn: { borderRadius: 14 },
  skipLink: { alignItems: 'center', paddingVertical: 4 },
  skipText: { fontFamily: 'Inter', fontSize: 14, color: ON_VARIANT },
});
