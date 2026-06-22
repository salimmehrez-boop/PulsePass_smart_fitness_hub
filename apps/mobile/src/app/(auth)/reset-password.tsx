import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StyleSheet, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { resetPassword } from '../../lib/auth';

export default function ResetPasswordScreen() {
  const router = useRouter();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError('Lien de réinitialisation invalide ou manquant.');
    }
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

    if (!token) {
      setError('Lien de réinitialisation invalide.');
      return;
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      setError(passwordError);
      return;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas.');
      return;
    }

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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <ScrollView contentContainerStyle={styles.content}>
        <Typography variant="headline" style={styles.title}>
          Nouveau mot de passe
        </Typography>
        <Typography variant="caption">Choisis un mot de passe sécurisé.</Typography>

        <Card style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Nouveau mot de passe"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />
          <TextInput
            style={styles.input}
            placeholder="Confirmer le mot de passe"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            secureTextEntry
            value={confirmPassword}
            onChangeText={setConfirmPassword}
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
            title="Réinitialiser"
            onPress={handleSubmit}
            loading={isLoading}
            disabled={!password || !confirmPassword || !token}
          />
        </Card>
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
