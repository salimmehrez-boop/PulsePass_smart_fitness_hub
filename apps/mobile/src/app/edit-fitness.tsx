import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Typography, Button, kineticTokens } from '@pulsepass/ui';
import { SelectableOption } from '../components/SelectableOption';
import {
  getFitnessProfile,
  updateFitnessProfile,
  type FitnessGoal,
  type ActivityType,
  type FitnessLevel,
  type Frequency,
} from '../lib/auth';

const GOALS: { value: FitnessGoal; label: string }[] = [
  { value: 'WEIGHT_LOSS', label: 'Perdre du poids' },
  { value: 'MUSCLE_GAIN', label: 'Prendre du muscle' },
  { value: 'ENDURANCE', label: 'Améliorer mon endurance' },
  { value: 'FLEXIBILITY', label: 'Gagner en souplesse' },
  { value: 'WELLNESS', label: 'Bien-être général' },
];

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

const LEVELS: { value: FitnessLevel; label: string }[] = [
  { value: 'BEGINNER', label: 'Débutant' },
  { value: 'INTERMEDIATE', label: 'Intermédiaire' },
  { value: 'ADVANCED', label: 'Avancé' },
  { value: 'ATHLETE', label: 'Athlète' },
];

const FREQUENCIES: { value: Frequency; label: string }[] = [
  { value: 'DAILY', label: 'Tous les jours' },
  { value: 'THREE_WEEK', label: '3x par semaine' },
  { value: 'TWO_WEEK', label: '2x par semaine' },
  { value: 'WEEKLY', label: '1x par semaine' },
  { value: 'OCCASIONAL', label: 'Occasionnellement' },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Typography variant="title">{title}</Typography>
      <View style={styles.options}>{children}</View>
    </View>
  );
}

export default function EditFitnessScreen() {
  const router = useRouter();
  const [goals, setGoals] = useState<FitnessGoal[]>([]);
  const [activities, setActivities] = useState<ActivityType[]>([]);
  const [level, setLevel] = useState<FitnessLevel>('BEGINNER');
  const [frequency, setFrequency] = useState<Frequency>('WEEKLY');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getFitnessProfile()
      .then(profile => {
        setGoals(profile.goals);
        setActivities(profile.activities);
        setLevel(profile.level);
        setFrequency(profile.frequency);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  function toggleGoal(value: FitnessGoal) {
    setGoals(prev =>
      prev.includes(value)
        ? prev.filter(g => g !== value)
        : prev.length < 3
          ? [...prev, value]
          : prev
    );
  }

  function toggleActivity(value: ActivityType) {
    setActivities(prev =>
      prev.includes(value) ? prev.filter(a => a !== value) : [...prev, value]
    );
  }

  async function handleSave() {
    setSaving(true);
    setError(null);

    try {
      await updateFitnessProfile({ goals, activities, level, frequency });
      router.back();
    } catch {
      setError('La mise à jour a échoué. Réessaie.');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator color={kineticTokens.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Profil fitness</Typography>

      <Section title="Objectifs">
        {GOALS.map(item => (
          <SelectableOption
            key={item.value}
            label={item.label}
            selected={goals.includes(item.value)}
            onPress={() => toggleGoal(item.value)}
          />
        ))}
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          Jusqu'à 3 objectifs
        </Typography>
      </Section>

      <Section title="Activités préférées">
        {ACTIVITIES.map(item => (
          <SelectableOption
            key={item.value}
            label={item.label}
            selected={activities.includes(item.value)}
            onPress={() => toggleActivity(item.value)}
          />
        ))}
      </Section>

      <Section title="Niveau">
        {LEVELS.map(item => (
          <SelectableOption
            key={item.value}
            label={item.label}
            selected={level === item.value}
            onPress={() => setLevel(item.value)}
          />
        ))}
      </Section>

      <Section title="Fréquence d'entraînement">
        {FREQUENCIES.map(item => (
          <SelectableOption
            key={item.value}
            label={item.label}
            selected={frequency === item.value}
            onPress={() => setFrequency(item.value)}
          />
        ))}
      </Section>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      <Button
        title={saving ? 'Enregistrement...' : 'Enregistrer'}
        onPress={handleSave}
        disabled={saving || goals.length === 0 || activities.length === 0}
      />
      <Button title="Annuler" onPress={() => router.back()} variant="ghost" />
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
    gap: kineticTokens.spacing.xl,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: kineticTokens.colors.background,
  },
  section: {
    gap: kineticTokens.spacing.md,
  },
  options: {
    gap: kineticTokens.spacing.sm,
  },
});
