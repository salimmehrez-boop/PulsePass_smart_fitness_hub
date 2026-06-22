import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View } from 'react-native';
import { Button, Typography, kineticTokens } from '@pulsepass/ui';
import { SelectableOption } from '../../components/SelectableOption';
import { useOnboardingStore } from '../../stores/onboarding';
import type { FitnessLevel } from '../../lib/auth';

const LEVELS: { value: FitnessLevel; label: string; description: string }[] = [
  { value: 'BEGINNER', label: 'Débutant', description: 'Je reprends ou je commence le sport' },
  { value: 'INTERMEDIATE', label: 'Intermédiaire', description: 'Je pratique régulièrement' },
  { value: 'ADVANCED', label: 'Avancé', description: "Je suis à l'aise sur plusieurs activités" },
  { value: 'ATHLETE', label: 'Athlète', description: "Je m'entraîne de manière intensive" },
];

export default function OnboardingLevelScreen() {
  const router = useRouter();
  const { level, setLevel } = useOnboardingStore();

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Typography variant="headline" style={styles.title}>
          Ton niveau
        </Typography>
        <Typography variant="caption">Comment décrirais-tu ton niveau actuel ?</Typography>
      </View>

      <View style={styles.options}>
        {LEVELS.map(item => (
          <SelectableOption
            key={item.value}
            label={`${item.label}\n${item.description}`}
            selected={level === item.value}
            onPress={() => setLevel(item.value)}
          />
        ))}
      </View>

      <Button
        title="Continuer"
        onPress={() => router.push('/onboarding-frequency')}
        disabled={!level}
      />
      <Button title="Passer" onPress={() => router.push('/onboarding-frequency')} variant="ghost" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    backgroundColor: kineticTokens.colors.background,
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  header: {
    gap: kineticTokens.spacing.sm,
  },
  title: {
    color: kineticTokens.colors.primary,
  },
  options: {
    gap: kineticTokens.spacing.md,
  },
});
