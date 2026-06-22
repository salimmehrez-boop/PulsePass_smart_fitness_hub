import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View } from 'react-native';
import { Button, Typography, kineticTokens } from '@pulsepass/ui';
import { SelectableOption } from '../../components/SelectableOption';
import { useOnboardingStore } from '../../stores/onboarding';
import type { FitnessGoal } from '../../lib/auth';

const GOALS: { value: FitnessGoal; label: string }[] = [
  { value: 'WEIGHT_LOSS', label: 'Perdre du poids' },
  { value: 'MUSCLE_GAIN', label: 'Prendre du muscle' },
  { value: 'ENDURANCE', label: 'Améliorer mon endurance' },
  { value: 'FLEXIBILITY', label: 'Gagner en souplesse' },
  { value: 'WELLNESS', label: 'Bien-être général' },
];

export default function OnboardingGoalsScreen() {
  const router = useRouter();
  const { goals, setGoals } = useOnboardingStore();

  function toggleGoal(value: FitnessGoal) {
    if (goals.includes(value)) {
      setGoals(goals.filter(g => g !== value));
    } else if (goals.length < 3) {
      setGoals([...goals, value]);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Typography variant="headline" style={styles.title}>
          Tes objectifs
        </Typography>
        <Typography variant="caption">Sélectionne jusqu'à 3 objectifs</Typography>
      </View>

      <View style={styles.options}>
        {GOALS.map(goal => (
          <SelectableOption
            key={goal.value}
            label={goal.label}
            selected={goals.includes(goal.value)}
            onPress={() => toggleGoal(goal.value)}
          />
        ))}
      </View>

      <Button
        title="Continuer"
        onPress={() => router.push('/onboarding-activities')}
        disabled={goals.length === 0}
      />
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
