import { useState } from 'react';
import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View, Text } from 'react-native';
import { Button, kineticTokens } from '@pulsepass/ui';
import { MaterialIcons } from '@expo/vector-icons';
import { SelectableOption } from '../../components/SelectableOption';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { useOnboardingStore } from '../../stores/onboarding';
import { updateFitnessProfile } from '../../lib/auth';
import type { Frequency } from '../../lib/auth';

const ERROR = '#ffb4ab';

const FREQUENCIES: { value: Frequency; label: string; description: string }[] = [
  { value: 'DAILY', label: 'Tous les jours', description: 'Objectif élite — 7 séances / semaine' },
  { value: 'THREE_WEEK', label: '3 fois par semaine', description: 'Rythme optimal pour progresser vite' },
  { value: 'TWO_WEEK', label: '2 fois par semaine', description: 'Idéal pour rester actif régulièrement' },
  { value: 'WEEKLY', label: 'Une fois par semaine', description: 'Pour commencer en douceur' },
  { value: 'OCCASIONAL', label: "À l'occasion", description: 'Quand l\'envie est là' },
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
      await updateFitnessProfile({ goals, activities, level, frequency });
      reset();
      router.replace('/(tabs)');
    } catch {
      setError('Impossible de sauvegarder ton profil. Réessaie.');
      setIsLoading(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <OnboardingHeader
        step={4}
        totalSteps={4}
        icon="calendar-today"
        title="Ta fréquence"
        subtitle="Combien de fois par semaine veux-tu t'entraîner ?"
      />

      <View style={styles.options}>
        {FREQUENCIES.map(item => (
          <SelectableOption
            key={item.value}
            label={item.label}
            description={item.description}
            selected={frequency === item.value}
            onPress={() => useOnboardingStore.getState().setFrequency(item.value)}
          />
        ))}
      </View>

      {error && (
        <View style={styles.errorBanner}>
          <MaterialIcons name="error-outline" size={15} color={ERROR} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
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
  options: {
    gap: kineticTokens.spacing.sm,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#3d1515',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#7a2929',
  },
  errorText: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 13,
    color: ERROR,
  },
});
