import { useCallback, useState } from 'react';
import {
  View,
  StyleSheet,
  SectionList,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import { cancelBooking, type Booking } from '../lib/auth';
import { syncBookings } from '../lib/offlineApi';
import { useWalletStore } from '../stores/wallet';

type Section = {
  title: string;
  data: Booking[];
};

const STATUS_LABELS: Record<string, string> = {
  CONFIRMED: 'À venir',
  CHECKED_IN: 'Effectuée',
  CANCELLED: 'Annulée',
  NO_SHOW: 'Absent',
  PENDING: 'En attente',
};

const STATUS_COLORS: Record<string, string> = {
  CONFIRMED: kineticTokens.colors.primary,
  CHECKED_IN: kineticTokens.colors.success,
  CANCELLED: kineticTokens.colors['on-surface-variant'],
  NO_SHOW: kineticTokens.colors.error,
  PENDING: kineticTokens.colors['on-surface-variant'],
};

function formatSlot(startAt: string, endAt: string): string {
  const start = new Date(startAt);
  const end = new Date(endAt);
  const day = start.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const timeStart = start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const timeEnd = end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${day}, ${timeStart} – ${timeEnd}`;
}

export default function MyBookingsScreen() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const { balance, setBalance } = useWalletStore();

  async function load(quiet = false) {
    if (!quiet) setLoading(true);
    try {
      const data = await syncBookings();
      setBookings(data);
    } catch {
      // cached data is already returned by syncBookings when possible
      setBookings([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useFocusEffect(
    useCallback(() => {
      load();
    }, [])
  );

  async function handleCancel(booking: Booking) {
    Alert.alert(
      'Annuler la réservation',
      `Annuler la séance ${booking.slot.activityType.toLowerCase()} du ${new Date(
        booking.slot.startAt
      ).toLocaleDateString('fr-FR')} ? Vos ${booking.creditsDeducted} crédits seront remboursés.`,
      [
        { text: 'Non', style: 'cancel' },
        {
          text: 'Oui, annuler',
          style: 'destructive',
          onPress: async () => {
            setCancellingId(booking.id);
            try {
              const result = await cancelBooking(booking.id);
              setBalance(balance + result.creditsRefunded);
              setBookings(prev =>
                prev.map(b => (b.id === booking.id ? { ...b, status: 'CANCELLED' } : b))
              );
            } catch (err) {
              const message =
                err instanceof Error ? err.message : "Impossible d'annuler la réservation.";
              Alert.alert('Erreur', message);
            } finally {
              setCancellingId(null);
            }
          },
        },
      ]
    );
  }

  const now = new Date();
  const upcoming = bookings.filter(b => b.status === 'CONFIRMED' && new Date(b.slot.startAt) > now);
  const past = bookings.filter(b => b.status !== 'CONFIRMED' || new Date(b.slot.startAt) <= now);

  const sections: Section[] = [];
  if (upcoming.length > 0) sections.push({ title: 'À venir', data: upcoming });
  if (past.length > 0) sections.push({ title: 'Historique', data: past });

  return (
    <View style={styles.container}>
      {loading ? (
        <ActivityIndicator color={kineticTokens.colors.primary} style={styles.loader} />
      ) : bookings.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
            Aucune réservation pour le moment.
          </Typography>
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                load(true);
              }}
              tintColor={kineticTokens.colors.primary}
            />
          }
          renderSectionHeader={({ section }) => (
            <Typography
              variant="label"
              color={kineticTokens.colors['on-surface-variant']}
              style={styles.sectionHeader}
            >
              {section.title.toUpperCase()}
            </Typography>
          )}
          renderItem={({ item }) => {
            const isCancellable = item.status === 'CONFIRMED' && new Date(item.slot.startAt) > now;

            return (
              <Card style={styles.card}>
                <View style={styles.row}>
                  <Typography variant="title">{item.slot.activityType}</Typography>
                  <View
                    style={[styles.badge, { backgroundColor: STATUS_COLORS[item.status] + '22' }]}
                  >
                    <Typography
                      variant="caption"
                      color={STATUS_COLORS[item.status] ?? kineticTokens.colors['on-surface']}
                    >
                      {STATUS_LABELS[item.status] ?? item.status}
                    </Typography>
                  </View>
                </View>

                <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
                  {formatSlot(item.slot.startAt, item.slot.endAt)}
                </Typography>

                <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                  {item.slot.facility.name} — {item.slot.facility.address}
                </Typography>

                <View style={styles.footer}>
                  <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                    {item.creditsDeducted} crédits
                  </Typography>
                  {isCancellable && (
                    <Button
                      title={cancellingId === item.id ? 'Annulation...' : 'Annuler'}
                      variant="ghost"
                      disabled={cancellingId === item.id}
                      onPress={() => handleCancel(item)}
                    />
                  )}
                </View>
              </Card>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  loader: {
    marginTop: 80,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: kineticTokens.spacing.xl,
  },
  content: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.md,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  sectionHeader: {
    marginBottom: kineticTokens.spacing.sm,
    marginTop: kineticTokens.spacing.md,
  },
  card: {
    gap: kineticTokens.spacing.sm,
    marginBottom: kineticTokens.spacing.md,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    paddingHorizontal: kineticTokens.spacing.sm,
    paddingVertical: 2,
    borderRadius: kineticTokens.radius.full,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: kineticTokens.spacing.xs,
  },
});
