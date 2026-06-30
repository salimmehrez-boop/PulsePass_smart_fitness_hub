import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View, Text } from 'react-native';
import { Button, kineticTokens } from '@pulsepass/ui';
import { SelectableOption } from '../../components/SelectableOption';
import { OnboardingHeader } from '../../components/OnboardingHeader';
import { useOnboardingStore } from '../../stores/onboarding';
import type { ActivityType } from '../../lib/auth';

const ACTIVITIES: { value: ActivityType; label: string; description: string }[] = [
  { value: 'YOGA', label: 'Yoga', description: 'Postures, respiration et méditation' },
  { value: 'PADEL', label: 'Padel', description: 'Sport de raquette en double' },
  { value: 'SWIMMING', label: 'Natation', description: 'Cardio complet à faible impact' },
  { value: 'CROSSFIT', label: 'CrossFit', description: 'Entraînement fonctionnel intense' },
  { value: 'RUNNING', label: 'Running', description: 'Course à pied indoor et outdoor' },
  { value: 'PILATES', label: 'Pilates', description: 'Gainage, posture et renforcement' },
  { value: 'MUSCULATION', label: 'Musculation', description: 'Poids libres et machines' },
  { value: 'BOXING', label: 'Boxe', description: 'Cardio et technique de frappe' },
  { value: 'DANCE', label: 'Danse', description: 'Rythme, expression et cardio' },
];

export default function OnboardingActivitiesScreen() {
  const router = useRouter();
  const { activities, setActivities } = useOnboardingStore();

  function toggleActivity(value: ActivityType) {
    if (activities.includes(value)) {
      setActivities(activities.filter(a => a !== value));
    } else {
      setActivities([...activities, value]);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <OnboardingHeader
        step={2}
        totalSteps={4}
        icon="sports"
        title="Tes activités"
        subtitle="Choisis les sports qui t'intéressent"
      />

      <View style={styles.options}>
        {ACTIVITIES.map(activity => (
          <SelectableOption
            key={activity.value}
            label={activity.label}
            description={activity.description}
            selected={activities.includes(activity.value)}
            onPress={() => toggleActivity(activity.value)}
          />
        ))}
      </View>

      {activities.length > 0 && (
        <Text style={styles.selectionHint}>{activities.length} activité{activities.length > 1 ? 's' : ''} sélectionnée{activities.length > 1 ? 's' : ''}</Text>
      )}

      <Button
        title="Continuer"
        onPress={() => router.push('/onboarding-level')}
        disabled={activities.length === 0}
      />
      <Button title="Passer" onPress={() => router.push('/onboarding-level')} variant="ghost" />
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
