import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import { useAuthStore } from '../../stores/auth';
import { useWalletStore } from '../../stores/wallet';
import { getWallet, getBookings, getBadges, type Booking, type Badge } from '../../lib/auth';
import { AppHeader } from '../../components/AppHeader';

const ACTIVITY_LABELS: Record<string, string> = {
  YOGA: 'Yoga',
  PADEL: 'Padel',
  SWIMMING: 'Natation',
  CROSSFIT: 'CrossFit',
  RUNNING: 'Running',
  PILATES: 'Pilates',
  MUSCULATION: 'Musculation',
  BOXING: 'Boxe',
  DANCE: 'Danse',
};

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

function formatSlotTime(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const dayLabel = isSameDay(d, today)
    ? "Aujourd'hui"
    : isSameDay(d, tomorrow)
      ? 'Demain'
      : d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });

  const timeLabel = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  return `${dayLabel} à ${timeLabel}`;
}

function getCheckedInThisWeek(bookings: Booking[]): number {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  startOfWeek.setHours(0, 0, 0, 0);
  return bookings.filter(
    b => b.status === 'CHECKED_IN' && b.checkedInAt && new Date(b.checkedInAt) >= startOfWeek
  ).length;
}

function getNextBooking(bookings: Booking[]): Booking | null {
  const now = new Date();
  return (
    bookings
      .filter(b => b.status === 'CONFIRMED' && new Date(b.slot.startAt) > now)
      .sort((a, b) => new Date(a.slot.startAt).getTime() - new Date(b.slot.startAt).getTime())[0] ??
    null
  );
}

export default function HomeScreen() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { balance, setBalance } = useWalletStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getWallet()
        .then(w => setBalance(w.balance))
        .catch(() => {}),
      getBookings()
        .then(setBookings)
        .catch(() => {}),
      getBadges()
        .then(setBadges)
        .catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [setBalance]);

  const firstName = user?.firstName ?? user?.email?.split('@')[0] ?? 'Sportif';
  const nextBooking = getNextBooking(bookings);
  const sessionsThisWeek = getCheckedInThisWeek(bookings);
  const earnedBadges = badges.filter(b => b.earned);
  const latestBadge = earnedBadges[0] ?? null;

  return (
    <View style={styles.screen}>
      <AppHeader title="PULSEPASS" />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Typography variant="headline">
          {greeting()}, {firstName}
        </Typography>
        <Typography variant="caption">
          {new Date().toLocaleDateString('fr-FR', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
        </Typography>
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <MaterialIcons name="toll" size={18} color={kineticTokens.colors.primary} />
          <Typography variant="display" style={styles.statValue}>
            {balance}
          </Typography>
          <Typography variant="caption">Crédits</Typography>
        </Card>
        <Card style={styles.statCard}>
          <MaterialIcons name="fitness-center" size={18} color={kineticTokens.colors.primary} />
          <Typography variant="display" style={styles.statValue}>
            {sessionsThisWeek}
          </Typography>
          <Typography variant="caption">Séances / sem.</Typography>
        </Card>
        <Card style={styles.statCard}>
          <MaterialIcons name="military-tech" size={18} color={kineticTokens.colors.primary} />
          <Typography variant="display" style={styles.statValue}>
            {earnedBadges.length}
          </Typography>
          <Typography variant="caption">Badges</Typography>
        </Card>
      </View>

      {/* Next booking */}
      {!loading && (
        <View style={styles.section}>
          <Typography variant="title">Prochaine séance</Typography>
          {nextBooking ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Voir la réservation pour ${nextBooking.slot.facility.name}`}
              onPress={() => router.push(`/access-pass/${nextBooking.id}` as never)}
            >
              <Card style={styles.nextBookingCard}>
                <View style={styles.row}>
                  <Typography variant="label" color={kineticTokens.colors.primary}>
                    {ACTIVITY_LABELS[nextBooking.slot.activityType] ??
                      nextBooking.slot.activityType}
                  </Typography>
                  <Typography variant="label" color={kineticTokens.colors['on-surface-variant']}>
                    {nextBooking.creditsDeducted} CR
                  </Typography>
                </View>
                <Typography variant="title">{nextBooking.slot.facility.name}</Typography>
                <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
                  {formatSlotTime(nextBooking.slot.startAt)}
                </Typography>
                <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                  {nextBooking.slot.facility.address}
                </Typography>
                <Typography variant="label" color={kineticTokens.colors.tertiary}>
                  Voir le QR →
                </Typography>
              </Card>
            </TouchableOpacity>
          ) : (
            <Card style={styles.emptyCard}>
              <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
                Aucune séance prévue.
              </Typography>
              <Typography variant="caption">
                Explore les salles partenaires pour réserver ton prochain cours.
              </Typography>
            </Card>
          )}
        </View>
      )}

      {/* Last badge earned */}
      {latestBadge && (
        <View style={styles.section}>
          <Typography variant="title">Dernier badge</Typography>
          <TouchableOpacity accessibilityRole="button" accessibilityLabel="Voir tous les badges" onPress={() => router.push('/(tabs)/badges')}>
            <Card style={styles.badgeCard}>
              <View style={styles.row}>
                <View style={styles.badgeIconWrap}>
                  <MaterialIcons name="military-tech" size={28} color="#ffa500" />
                </View>
                <View style={styles.badgeText}>
                  <Typography variant="label" color={kineticTokens.colors.primary}>
                    {latestBadge.name}
                  </Typography>
                  <Typography variant="caption">{latestBadge.description}</Typography>
                </View>
              </View>
              {earnedBadges.length < badges.length && (
                <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                  {badges.length - earnedBadges.length} badge
                  {badges.length - earnedBadges.length > 1 ? 's' : ''} à débloquer →
                </Typography>
              )}
            </Card>
          </TouchableOpacity>
        </View>
      )}

      {/* Quick actions */}
      <View style={styles.section}>
        <Button
          title="Trouver une salle"
          onPress={() => router.push('/(tabs)/explore')}
          variant="primary"
          style={{ borderRadius: 14 }}
        />
        <Button
          title="Recharger mes crédits"
          onPress={() => router.push('/purchase-credits')}
          variant="secondary"
          style={{ borderRadius: 14 }}
        />
      </View>
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  header: {
    gap: kineticTokens.spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    gap: kineticTokens.spacing.sm,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: kineticTokens.spacing.xs,
  },
  statValue: {
    color: kineticTokens.colors.primary,
  },
  section: {
    gap: kineticTokens.spacing.md,
  },
  nextBookingCard: {
    gap: kineticTokens.spacing.sm,
  },
  emptyCard: {
    gap: kineticTokens.spacing.xs,
  },
  badgeCard: {
    gap: kineticTokens.spacing.sm,
  },
  badgeIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2a1500',
    borderWidth: 2,
    borderColor: '#ffa500',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    flex: 1,
    gap: kineticTokens.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: kineticTokens.spacing.md,
  },
});
