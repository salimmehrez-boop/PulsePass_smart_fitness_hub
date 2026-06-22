import { Link, Stack } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { Typography, kineticTokens } from '@pulsepass/ui';

export default function NotFoundScreen() {
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Oups !' }} />
      <Typography variant="headline">Page introuvable</Typography>
      <Link href="/(tabs)" style={styles.link}>
        <Typography variant="body" color={kineticTokens.colors.primary}>
          Retour à l'accueil
        </Typography>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: kineticTokens.spacing.lg,
    backgroundColor: kineticTokens.colors.background,
    gap: kineticTokens.spacing.md,
  },
  link: {
    marginTop: kineticTokens.spacing.md,
  },
});
