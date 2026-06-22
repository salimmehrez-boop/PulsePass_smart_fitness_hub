import { View, StyleSheet, ScrollView } from 'react-native';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';

export default function HomeScreen() {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Typography variant="headline">Bonjour 👋</Typography>
        <Typography variant="caption">Prêt pour ta prochaine séance ?</Typography>
      </View>

      <Card style={styles.heroCard}>
        <Typography variant="label" color={kineticTokens.colors.primary}>
          État de forme
        </Typography>
        <Typography variant="display" style={styles.score}>
          78
        </Typography>
        <Typography variant="body">Séance légère conseillée aujourd'hui.</Typography>
      </Card>

      <View style={styles.section}>
        <Typography variant="title">Suggestions</Typography>
        <Card style={styles.suggestionCard}>
          <Typography variant="body">Yoga Flow — 14h30</Typography>
          <Typography variant="caption">Studio Zen • 1.2 km</Typography>
        </Card>
        <Card style={styles.suggestionCard}>
          <Typography variant="body">Padel — 16h00</Typography>
          <Typography variant="caption">Padel Club • 2.5 km</Typography>
        </Card>
      </View>

      <Button title="Trouver une salle" onPress={() => {}} variant="primary" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  content: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  header: {
    marginTop: kineticTokens.spacing.xl,
    gap: kineticTokens.spacing.xs,
  },
  heroCard: {
    backgroundColor: kineticTokens.colors['surface-container'],
    gap: kineticTokens.spacing.sm,
  },
  score: {
    color: kineticTokens.colors.primary,
  },
  section: {
    gap: kineticTokens.spacing.md,
  },
  suggestionCard: {
    gap: kineticTokens.spacing.xs,
  },
});
