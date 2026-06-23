import { useState } from 'react';
import { useRouter } from 'expo-router';
import { View, StyleSheet, TextInput, KeyboardAvoidingView, Platform } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { login } from '../../lib/auth';
import { useAuthStore } from '../../stores/auth';
import { api } from '../../lib/api';
import { SocialLoginButtons } from '../../components/SocialLoginButtons';

export default function LoginScreen() {
  const router = useRouter();
  const { loginSuccess } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
      <View style={styles.content}>
        <Typography variant="headline" style={styles.title}>
          Connexion
        </Typography>
        <Typography variant="caption">Content de te revoir !</Typography>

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
            title="Se connecter"
            onPress={handleLogin}
            loading={isLoading}
            disabled={!email || !password}
          />
        </Card>

        <SocialLoginButtons onSuccess={handleSocialSuccess} onError={setError} />

        <Button title="Créer un compte" onPress={() => router.push('/register')} variant="ghost" />
        <Button
          title="Mot de passe oublié ?"
          onPress={() => router.push('/forgot-password')}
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
