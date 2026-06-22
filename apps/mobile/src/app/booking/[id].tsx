import { useEffect, useState } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { View, StyleSheet, ScrollView, Switch } from 'react-native';
import { Typography, Button, Card, kineticTokens } from '@pulsepass/ui';
import {
  getSlot,
  createBooking,
  getWallet,
  openBuddySession,
  type TimeSlot,
  type Booking,
} from '../../lib/auth';
import { useWalletStore } from '../../stores/wallet';
import { scheduleBookingReminder } from '../../lib/notifications';

function formatDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export default function BookingScreen() {
  const router = useRouter();
  const { id, facilityId } = useLocalSearchParams<{ id: string; facilityId: string }>();
  const [slot, setSlot] = useState<TimeSlot | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [buddyOpen, setBuddyOpen] = useState(false);
  const { balance, setBalance } = useWalletStore();

  useEffect(() => {
    if (!id || !facilityId) return;

    async function load() {
      try {
        const [slotData, walletData] = await Promise.all([getSlot(facilityId, id), getWallet()]);
        setSlot(slotData);
        setBalance(walletData.balance);
      } catch {
        setError('Impossible de charger le créneau.');
      } finally {
        setIsLoading(false);
      }
    }

    load();
  }, [id, facilityId, setBalance]);

  async function handleConfirm() {
    if (!slot) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const newBooking = await createBooking({ slotId: slot.id });
      setBooking(newBooking);
      setBalance(balance - slot.creditCost);
      await scheduleBookingReminder(newBooking);
      if (buddyOpen) {
        openBuddySession(newBooking.id).catch(() => {});
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'La réservation a échoué.';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Typography variant="caption">Chargement...</Typography>
      </View>
    );
  }

  if (error && !booking) {
    return (
      <View style={styles.container}>
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
        <Button title="Retour" onPress={() => router.back()} variant="ghost" />
      </View>
    );
  }

  if (!slot) {
    return (
      <View style={styles.container}>
        <Typography variant="caption">Créneau introuvable.</Typography>
        <Button title="Retour" onPress={() => router.back()} variant="ghost" />
      </View>
    );
  }

  if (booking) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <Typography variant="headline" style={styles.successTitle}>
          Réservation confirmée
        </Typography>
        <Typography variant="body">
          Votre séance {booking.slot.activityType.toLowerCase()} est réservée.
        </Typography>
        <Card style={styles.summaryCard}>
          <Typography variant="title">{formatDate(booking.slot.startAt)}</Typography>
          <Typography variant="body">
            {formatTime(booking.slot.startAt)} - {formatTime(booking.slot.endAt)}
          </Typography>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            {booking.creditsDeducted} crédits débités
          </Typography>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            Solde restant : {balance} crédits
          </Typography>
        </Card>

        <Card style={styles.qrCard}>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            Présente ce QR token à l'entrée
          </Typography>
          <Typography variant="body" style={styles.qrToken}>
            {booking.qrToken}
          </Typography>
        </Card>

        <Button title="Retour à l'accueil" onPress={() => router.replace('/(tabs)')} />
      </ScrollView>
    );
  }

  const hasEnoughCredits = balance >= slot.creditCost;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline" style={styles.title}>
        Confirmer la réservation
      </Typography>

      <Card style={styles.summaryCard}>
        <Typography variant="title">{slot.activityType}</Typography>
        <Typography variant="body">{formatDate(slot.startAt)}</Typography>
        <Typography variant="body">
          {formatTime(slot.startAt)} - {formatTime(slot.endAt)}
        </Typography>
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          {slot.currentBookings}/{slot.capacity} places réservées
        </Typography>
      </Card>

      <View style={styles.balanceRow}>
        <Typography variant="body">Votre solde</Typography>
        <Typography variant="label" color={kineticTokens.colors.primary}>
          {balance} crédits
        </Typography>
      </View>

      <View style={styles.costRow}>
        <Typography variant="body">Coût</Typography>
        <Typography variant="label" color={kineticTokens.colors.primary}>
          {slot.creditCost} crédits
        </Typography>
      </View>

      <View style={styles.buddyRow}>
        <View style={styles.buddyText}>
          <Typography variant="body">Rechercher un buddy</Typography>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            Visible par d'autres membres sur ce créneau
          </Typography>
        </View>
        <Switch
          value={buddyOpen}
          onValueChange={setBuddyOpen}
          trackColor={{
            false: kineticTokens.colors['surface-container-high'],
            true: kineticTokens.colors.primary,
          }}
          thumbColor={kineticTokens.colors['on-primary']}
        />
      </View>

      {!hasEnoughCredits && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          Crédits insuffisants. Rechargez votre wallet pour réserver.
        </Typography>
      )}

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      <Button
        title={isSubmitting ? 'Réservation...' : 'Confirmer la réservation'}
        disabled={!hasEnoughCredits || isSubmitting}
        onPress={handleConfirm}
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
    gap: kineticTokens.spacing.md,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  title: {
    color: kineticTokens.colors.primary,
  },
  successTitle: {
    color: kineticTokens.colors.success,
  },
  summaryCard: {
    gap: kineticTokens.spacing.sm,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  qrCard: {
    gap: kineticTokens.spacing.sm,
    alignItems: 'center',
  },
  buddyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: kineticTokens.spacing.md,
  },
  buddyText: {
    flex: 1,
    gap: kineticTokens.spacing.xs,
  },
  qrToken: {
    fontFamily: kineticTokens.typography.label.fontFamily,
    textAlign: 'center',
  },
});
