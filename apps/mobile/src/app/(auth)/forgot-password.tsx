import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View, Text, StyleSheet, TextInput, KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import { Button, kineticTokens } from '@pulsepass/ui';
import { forgotPassword } from '../../lib/auth';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';
const ERROR = '#ffb4ab';
const SUCCESS = '#57f287';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [emailFocused, setEmailFocused] = useState(false);

  async function handleSubmit() {
    setError(null);
    setMessage(null);
    setIsLoading(true);
    try {
      const result = await forgotPassword({ email });
      setMessage(result.message);
    } catch {
      setError('Impossible de traiter la demande. Réessaie plus tard.');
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
            <MaterialIcons name="mail" size={30} color={ON_PRIMARY} />
          </View>
          <Text style={styles.logoText}>PULSEPASS</Text>
          <Text style={styles.tagline}>Réinitialisation du mot de passe</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.formTitle}>Mot de passe oublié</Text>
          <Text style={styles.subtitle}>
            Saisis ton email et nous t'enverrons un lien de réinitialisation.
          </Text>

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
                returnKeyType="send"
                onSubmitEditing={handleSubmit}
                value={email}
                onChangeText={setEmail}
                onFocus={() => setEmailFocused(true)}
                onBlur={() => setEmailFocused(false)}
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
            title="Envoyer le lien"
            onPress={handleSubmit}
            loading={isLoading}
            disabled={!email}
            style={styles.submitBtn}
          />
        </View>

        <TouchableOpacity onPress={() => router.push('/login')} style={styles.backLink} accessibilityRole="link">
          <MaterialIcons name="arrow-back" size={16} color={ON_VARIANT} />
          <Text style={styles.backText}>Retour à la connexion</Text>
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
  formTitle: {
    fontFamily: 'Montserrat',
    fontSize: 20,
    fontWeight: '800',
    color: ON_SURFACE,
  },
  subtitle: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: ON_VARIANT,
    lineHeight: 20,
    marginTop: -4,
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
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  backText: { fontFamily: 'Inter', fontSize: 14, color: ON_VARIANT },
});
