import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View } from 'react-native';
import { Button, Typography, kineticTokens } from '@pulsepass/ui';
import { SelectableOption } from '../../components/SelectableOption';
import { useOnboardingStore } from '../../stores/onboarding';
import { updateFitnessProfile } from '../../lib/auth';
import type { Frequency } from '../../lib/auth';

const FREQUENCIES: { value: Frequency; label: string }[] = [
  { value: 'DAILY', label: 'Tous les jours' },
  { value: 'THREE_WEEK', label: '3 fois par semaine' },
  { value: 'TWO_WEEK', label: '2 fois par semaine' },
  { value: 'WEEKLY', label: 'Une fois par semaine' },
  { value: 'OCCASIONAL', label: "À l'occasion" },
];

export default function OnboardingFrequencyScreen() {
  const router = useRouter();
  const { frequency, level, goals, activities, reset } = useOnboardingStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFinish() {
    if (!frequency || !level) return;

    setError(null);
    setIsLoading(true);

    try {
      await updateFitnessProfile({
        goals,
        activities,
        level,
        frequency,
      });
      reset();
      router.replace('/(tabs)');
    } catch {
      setError('Impossible de sauvegarder ton profil. Réessaie.');
      setIsLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <Typography variant="headline" style={styles.title}>
          Ta fréquence
        </Typography>
        <Typography variant="caption">Combien de fois par semaine veux-tu t'entraîner ?</Typography>
      </View>

      <View style={styles.options}>
        {FREQUENCIES.map(item => (
          <SelectableOption
            key={item.value}
            label={item.label}
            selected={frequency === item.value}
            onPress={() => useOnboardingStore.getState().setFrequency(item.value)}
          />
        ))}
      </View>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      <Button title="Terminer" onPress={handleFinish} loading={isLoading} disabled={!frequency} />
      <Button title="Passer" onPress={() => router.replace('/(tabs)')} variant="ghost" />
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
