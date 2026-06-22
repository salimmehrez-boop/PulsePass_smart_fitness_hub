import { useRouter } from 'expo-router';
import { StyleSheet, ScrollView, View } from 'react-native';
import { Button, Typography, kineticTokens } from '@pulsepass/ui';
import { SelectableOption } from '../../components/SelectableOption';
import { useOnboardingStore } from '../../stores/onboarding';
import type { ActivityType } from '../../lib/auth';

const ACTIVITIES: { value: ActivityType; label: string }[] = [
  { value: 'YOGA', label: 'Yoga' },
  { value: 'PADEL', label: 'Padel' },
  { value: 'SWIMMING', label: 'Natation' },
  { value: 'CROSSFIT', label: 'CrossFit' },
  { value: 'RUNNING', label: 'Running' },
  { value: 'PILATES', label: 'Pilates' },
  { value: 'MUSCULATION', label: 'Musculation' },
  { value: 'BOXING', label: 'Boxe' },
  { value: 'DANCE', label: 'Danse' },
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
      <View style={styles.header}>
        <Typography variant="headline" style={styles.title}>
          Activités préférées
        </Typography>
        <Typography variant="caption">Sélectionne les activités qui t'intéressent</Typography>
      </View>

      <View style={styles.options}>
        {ACTIVITIES.map(activity => (
          <SelectableOption
            key={activity.value}
            label={activity.label}
            selected={activities.includes(activity.value)}
            onPress={() => toggleActivity(activity.value)}
          />
        ))}
      </View>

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
