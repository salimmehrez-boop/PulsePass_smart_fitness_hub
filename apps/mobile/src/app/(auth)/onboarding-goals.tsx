import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View, Text } from 'react-native';
import { Button, kineticTokens } from '@pulsepass/ui';
import { SelectableOption } from '../../components/SelectableOption';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { useOnboardingStore } from '../../stores/onboarding';
import type { FitnessGoal } from '../../lib/auth';

const GOALS: { value: FitnessGoal; label: string; description: string }[] = [
  { value: 'WEIGHT_LOSS', label: 'Perdre du poids', description: 'Brûler des calories et affiner ta silhouette' },
  { value: 'MUSCLE_GAIN', label: 'Prendre du muscle', description: 'Développer ta masse musculaire' },
  { value: 'ENDURANCE', label: 'Améliorer mon endurance', description: 'Courir plus loin, plus longtemps' },
  { value: 'FLEXIBILITY', label: 'Gagner en souplesse', description: 'Yoga, pilates et mobilité' },
  { value: 'WELLNESS', label: 'Bien-être général', description: 'Réduire le stress et te sentir mieux' },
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
      <OnboardingHeader
        step={1}
        totalSteps={4}
        icon="flag"
        title="Tes objectifs"
        subtitle="Sélectionne jusqu'à 3 objectifs fitness"
      />

      <View style={styles.options}>
        {GOALS.map(goal => (
          <SelectableOption
            key={goal.value}
            label={goal.label}
            description={goal.description}
            selected={goals.includes(goal.value)}
            onPress={() => toggleGoal(goal.value)}
          />
        ))}
      </View>

      {goals.length > 0 && (
        <Text style={styles.selectionHint}>{goals.length} / 3 sélectionné{goals.length > 1 ? 's' : ''}</Text>
      )}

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
  options: {
    gap: kineticTokens.spacing.sm,
  },
  selectionHint: {
    fontFamily: 'JetBrains Mono',
    fontSize: 11,
    color: '#c3f400',
    letterSpacing: 1,
    marginTop: -8,
  },
});
