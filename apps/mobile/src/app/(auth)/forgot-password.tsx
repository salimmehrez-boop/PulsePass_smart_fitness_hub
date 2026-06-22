import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { forgotPassword } from '../../lib/auth';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Typography variant="headline" style={styles.title}>
          Mot de passe oublié
        </Typography>
        <Typography variant="caption">
          Saisis ton email et nous t'enverrons un lien de réinitialisation.
        </Typography>

        <Card style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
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
            title="Envoyer le lien"
            onPress={handleSubmit}
            loading={isLoading}
            disabled={!email}
          />
        </Card>

        <Button
          title="Retour à la connexion"
          onPress={() => router.push('/login')}
          variant="ghost"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  title: {
    color: kineticTokens.colors.primary,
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
