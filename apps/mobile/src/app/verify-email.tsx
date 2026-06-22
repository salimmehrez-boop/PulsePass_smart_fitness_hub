import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, View, KeyboardAvoidingView, Platform, TextInput } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { resendVerificationEmail, verifyEmailToken, getFitnessProfile } from '../lib/auth';

export default function VerifyEmailScreen() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        <Typography variant="headline" style={styles.title}>
          Vérifie ton email
        </Typography>
        <Typography variant="body" style={styles.subtitle}>
          Un lien de vérification t'a été envoyé. Saisis-le ci-dessous ou clique sur le lien dans
          l'email.
        </Typography>

        <Card style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Colle le token de vérification ici"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            autoCapitalize="none"
            value={token}
            onChangeText={setToken}
          />

          {message && (
            <Typography variant="caption" color={kineticTokens.colors.success}>
              {message}
            </Typography>
          )}

          {error && (
            <Typography variant="caption" color={kineticTokens.colors.error}>
              {error}
            </Typography>
          )}

          <Button
            title="Vérifier"
            onPress={handleVerify}
            loading={isVerifying}
            disabled={!token.trim()}
          />
        </Card>

        <Button
          title="Renvoyer l'email"
          onPress={handleResend}
          loading={isResending}
          variant="secondary"
        />

        <Button
          title="Retour à l'accueil"
          onPress={() => router.replace('/(tabs)')}
          variant="ghost"
        />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
  },
  title: {
    color: kineticTokens.colors.primary,
  },
  subtitle: {
    color: kineticTokens.colors['on-surface-variant'],
  },
  form: {
    gap: kineticTokens.spacing.md,
  },
  input: {
    backgroundColor: kineticTokens.colors['surface-container-low'],
    color: kineticTokens.colors['on-surface'],
    borderRadius: kineticTokens.radius.md,
    padding: kineticTokens.spacing.md,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
  },
});
