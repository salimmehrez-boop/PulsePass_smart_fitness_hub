import { useEffect, useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StyleSheet, ScrollView, View } from 'react-native';
import { Button, Typography, Card, kineticTokens } from '@pulsepass/ui';
import { getFacility, getFacilitySlots, type FacilityDetail, type TimeSlot } from '../../lib/auth';

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export default function FacilityDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [facility, setFacility] = useState<FacilityDetail | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    async function load() {
      try {
        const [facilityData, slotsData] = await Promise.all([
          getFacility(id),
          getFacilitySlots(id),
        ]);
        setFacility(facilityData);
        setSlots(slotsData);
      } catch {
        setError('Impossible de charger la salle.');
      } finally {
        setIsLoading(false);
      }
    }

    load();
  }, [id]);

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Typography variant="caption">Chargement...</Typography>
      </View>
    );
  }

  if (error || !facility) {
    return (
      <View style={styles.container}>
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error ?? 'Salle introuvable.'}
        </Typography>
        <Button title="Retour" onPress={() => router.back()} variant="ghost" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline" style={styles.title}>
        {facility.name}
      </Typography>

      <Typography variant="body">{facility.description}</Typography>
      <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
        {facility.address}
      </Typography>

      <View style={styles.row}>
        <Typography variant="caption" color={kineticTokens.colors.success}>
          {facility.rating} ({facility.reviewCount} avis)
        </Typography>
        <Typography variant="caption" color={kineticTokens.colors.primary}>
          Dès {facility.minCredits ?? '-'} crédits
        </Typography>
      </View>

      <Card style={styles.amenitiesCard}>
        <Typography variant="title">Équipements</Typography>
        <Typography variant="body">{facility.amenities.join(' • ')}</Typography>
      </Card>

      <Typography variant="title">Créneaux disponibles</Typography>

      {slots.length === 0 && <Typography variant="caption">Aucun créneau disponible.</Typography>}

      {slots.map(slot => (
        <Card key={slot.id} style={styles.slotCard}>
          <View style={styles.row}>
            <Typography variant="body">
              {formatDate(slot.startAt)} {formatTime(slot.startAt)} - {formatTime(slot.endAt)}
            </Typography>
            <Typography variant="label" color={kineticTokens.colors.primary}>
              {slot.creditCost} CR
            </Typography>
          </View>
          <Typography variant="caption">
            {slot.activityType} • {slot.currentBookings}/{slot.capacity} places
          </Typography>
          <Button
            title={slot.status === 'FULL' ? 'Complet' : 'Réserver'}
            disabled={slot.status === 'FULL'}
            onPress={() =>
              router.push({
                pathname: '/booking/[id]',
                params: { id: slot.id, facilityId: facility.id },
              })
            }
          />
        </Card>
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
  title: {
    color: kineticTokens.colors.primary,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  amenitiesCard: {
    gap: kineticTokens.spacing.sm,
  },
  slotCard: {
    gap: kineticTokens.spacing.sm,
  },
});
