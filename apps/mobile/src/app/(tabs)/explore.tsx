import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TextInput, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { getFacilities, type Facility, type FacilityActivityType } from '../../lib/auth';

const ACTIVITIES: { value: FacilityActivityType; label: string }[] = [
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

export default function ExploreScreen() {
  const router = useRouter();
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [activity, setActivity] = useState<FacilityActivityType | null>(null);
  const [maxCredits, setMaxCredits] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadFacilities() {
    setIsLoading(true);
    setError(null);

    try {
      const data = await getFacilities({
        activity: activity ?? undefined,
        maxCredits: maxCredits ? Number(maxCredits) : undefined,
        lat: 48.8566,
        lng: 2.3522,
        maxDistanceKm: 20,
        limit: 20,
      });
      setFacilities(data);
    } catch {
      setError('Impossible de charger les salles.');
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadFacilities();
  }, [activity, maxCredits]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Explorer</Typography>
      <Typography variant="caption">Salles partenaires près de toi</Typography>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filters}>
        <TouchableOpacity
          onPress={() => setActivity(null)}
          style={[styles.filterChip, activity === null && styles.filterChipActive]}
        >
          <Typography
            variant="caption"
            color={
              activity === null
                ? kineticTokens.colors['on-primary']
                : kineticTokens.colors['on-surface']
            }
          >
            Tous
          </Typography>
        </TouchableOpacity>
        {ACTIVITIES.map(item => (
          <TouchableOpacity
            key={item.value}
            onPress={() => setActivity(item.value)}
            style={[styles.filterChip, activity === item.value && styles.filterChipActive]}
          >
            <Typography
              variant="caption"
              color={
                activity === item.value
                  ? kineticTokens.colors['on-primary']
                  : kineticTokens.colors['on-surface']
              }
            >
              {item.label}
            </Typography>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <TextInput
        style={styles.input}
        placeholder="Crédits max"
        placeholderTextColor={kineticTokens.colors['on-surface-variant']}
        keyboardType="number-pad"
        value={maxCredits}
        onChangeText={setMaxCredits}
      />

      {isLoading && <Typography variant="caption">Chargement...</Typography>}

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      {facilities.map(facility => (
        <TouchableOpacity
          key={facility.id}
          onPress={() => router.push({ pathname: '/facility/[id]', params: { id: facility.id } })}
        >
          <Card style={styles.facilityCard}>
            <View style={styles.row}>
              <Typography variant="title">{facility.name}</Typography>
              <Typography variant="label" color={kineticTokens.colors.primary}>
                {facility.minCredits ?? '-'} CR
              </Typography>
            </View>
            <Typography variant="body">
              {facility.activities.join(' • ')} • {facility.distanceKm?.toFixed(1) ?? '-'} km
            </Typography>
            <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
              {facility.address}
            </Typography>
            <Typography variant="caption" color={kineticTokens.colors.success}>
              {facility.rating} ({facility.reviewCount} avis)
            </Typography>
          </Card>
        </TouchableOpacity>
      ))}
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
    gap: kineticTokens.spacing.md,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  filters: {
    flexGrow: 0,
  },
  filterChip: {
    paddingVertical: kineticTokens.spacing.sm,
    paddingHorizontal: kineticTokens.spacing.md,
    borderRadius: kineticTokens.radius.full,
    backgroundColor: kineticTokens.colors['surface-container-low'],
    marginRight: kineticTokens.spacing.sm,
  },
  filterChipActive: {
    backgroundColor: kineticTokens.colors.primary,
  },
  input: {
    backgroundColor: kineticTokens.colors['surface-container-low'],
    color: kineticTokens.colors['on-surface'],
    borderRadius: kineticTokens.radius.md,
    padding: kineticTokens.spacing.md,
    borderWidth: 1,
    borderColor: kineticTokens.colors['surface-container-high'],
    fontFamily: kineticTokens.typography.body.fontFamily,
    fontSize: kineticTokens.typography.body.fontSize,
  },
  facilityCard: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
