import { useRouter } from 'expo-router';
import { View, StyleSheet, Image } from 'react-native';
import { Button, Typography, kineticTokens } from '@pulsepass/ui';
import iconPng from '../../assets/icon.png';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <Image source={iconPng} style={styles.logo} resizeMode="contain" />
        <Typography variant="display" style={styles.title}>
          PulsePass
        </Typography>
        <Typography variant="body" style={styles.subtitle}>
          Ton accès flexible au réseau fitness le plus complet.
        </Typography>
      </View>

      <View style={styles.actions}>
        <Button title="Commencer" onPress={() => router.push('/register')} variant="primary" />
        <Button title="J'ai déjà un compte" onPress={() => router.push('/login')} variant="ghost" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
    paddingHorizontal: kineticTokens.spacing.lg,
    justifyContent: 'space-between',
    paddingVertical: kineticTokens.spacing.xl * 2,
  },
  content: {
    alignItems: 'center',
    marginTop: kineticTokens.spacing.xl * 2,
  },
  logo: {
    width: 120,
    height: 120,
    marginBottom: kineticTokens.spacing.lg,
  },
  title: {
    textAlign: 'center',
    marginBottom: kineticTokens.spacing.sm,
    color: kineticTokens.colors.primary,
  },
  subtitle: {
    textAlign: 'center',
    color: kineticTokens.colors['on-surface-variant'],
    paddingHorizontal: kineticTokens.spacing.md,
  },
  actions: {
    gap: kineticTokens.spacing.md,
  },
});
