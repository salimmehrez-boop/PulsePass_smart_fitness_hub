import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, TextInput, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { register } from '../../lib/auth';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../lib/api';
import { SocialLoginButtons } from '../../components/SocialLoginButtons';

export default function RegisterScreen() {
  const router = useRouter();
  const { loginSuccess } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      const tokens = await register({ email, password, firstName, lastName });
      await finishAuth(tokens);
      router.replace('/verify-email');
    } catch {
      setError("Impossible de créer le compte. L'email est peut-être déjà utilisé.");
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
      router.replace('/(tabs)');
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
      <ScrollView contentContainerStyle={styles.content}>
        <Typography variant="headline" style={styles.title}>
          Créer un compte
        </Typography>
        <Typography variant="caption">Rejoins le réseau PulsePass.</Typography>

        <Card style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Prénom"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            value={firstName}
            onChangeText={setFirstName}
          />
          <TextInput
            style={styles.input}
            placeholder="Nom"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            value={lastName}
            onChangeText={setLastName}
          />
          <TextInput
            style={styles.input}
            placeholder="Email"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            autoCapitalize="none"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <TextInput
            style={styles.input}
            placeholder="Mot de passe"
            placeholderTextColor={kineticTokens.colors['on-surface-variant']}
            secureTextEntry
            value={password}
            onChangeText={setPassword}
          />

          {error && (
            <Typography variant="caption" color={kineticTokens.colors.error}>
              {error}
            </Typography>
          )}

          <Button
            title="S'inscrire"
            onPress={handleRegister}
            loading={isLoading}
            disabled={!email || !password}
          />
        </Card>

        <SocialLoginButtons onSuccess={handleSocialSuccess} onError={setError} />

        <Button title="J'ai déjà un compte" onPress={() => router.push('/login')} variant="ghost" />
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
