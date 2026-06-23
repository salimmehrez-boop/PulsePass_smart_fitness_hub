import { View, StyleSheet, ScrollView, FlatList } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import { AppHeader } from '../../components/AppHeader';
import { useAuthStore } from '../../stores/auth';
import { logout, getWallet, getBookings } from '../../lib/auth';
import { useWalletStore } from '../../stores/wallet';
import { useEffect, useState } from 'react';
import type { Booking } from '../../lib/auth';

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

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout: logoutStore } = useAuthStore();
  const { balance, setBalance } = useWalletStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(true);

  useEffect(() => {
    getWallet()
      .then(wallet => setBalance(wallet.balance))
      .catch(() => {});

    getBookings()
      .then(data => setBookings(data))
      .catch(() => {})
      .finally(() => setIsLoadingBookings(false));
  }, [setBalance]);

  async function handleLogout() {
    await logout();
    logoutStore();
    router.replace('/login');
  }

  return (
    <View style={styles.screen}>
      <AppHeader title="PROFIL" />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      <Card style={styles.profileCard}>
        <Typography variant="title">{user?.firstName ?? user?.email ?? 'Utilisateur'}</Typography>
        <Typography variant="caption">{user?.email}</Typography>
      </Card>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Typography variant="display" style={styles.statValue}>
            {bookings.length}
          </Typography>
          <Typography variant="caption">Séances</Typography>
        </Card>
        <Card style={styles.statCard}>
          <Typography variant="display" style={styles.statValue}>
            {balance}
          </Typography>
          <Typography variant="caption">Crédits</Typography>
        </Card>
      </View>

      <Typography variant="title">Réservations</Typography>

      {isLoadingBookings ? (
        <Typography variant="caption">Chargement...</Typography>
      ) : bookings.length === 0 ? (
        <Typography variant="caption">Aucune réservation pour le moment.</Typography>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={item => item.id}
          scrollEnabled={false}
          nestedScrollEnabled
          renderItem={({ item: booking }) => (
            <Card style={styles.bookingCard}>
              <View style={styles.bookingHeader}>
                <Typography variant="body">{booking.slot.facility.name}</Typography>
                <Typography
                  variant="label"
                  color={
                    booking.status === 'CHECKED_IN'
                      ? kineticTokens.colors.success
                      : kineticTokens.colors.primary
                  }
                >
                  {booking.status}
                </Typography>
              </View>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                {booking.slot.activityType} • {formatDate(booking.slot.startAt)}{' '}
                {formatTime(booking.slot.startAt)}
              </Typography>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                {booking.creditsDeducted} crédits
              </Typography>
              {booking.status === 'CONFIRMED' && (
                <Button
                  title="Voir le QR"
                  variant="secondary"
                  onPress={() =>
                    router.push({
                      pathname: '/booking/[id]',
                      params: { id: booking.slot.id, facilityId: booking.slot.facility.id },
                    })
                  }
                />
              )}
            </Card>
          )}
          ItemSeparatorComponent={() => <View style={{ height: kineticTokens.spacing.lg }} />}
        />
      )}

      <Button title="Recharger mes crédits" onPress={() => router.push('/purchase-credits')} />
      <Button
        title="Historique wallet"
        onPress={() => router.push('/wallet-history')}
        variant="secondary"
      />
      <Button
        title="Mes réservations"
        onPress={() => router.push('/my-bookings')}
        variant="secondary"
      />
      <Button
        title="Buddies disponibles"
        onPress={() => router.push('/buddy-sessions')}
        variant="secondary"
      />
      <Button title="Mes messages" onPress={() => router.push('/messages')} variant="secondary" />
      <Button
        title="Modifier le profil"
        onPress={() => router.push('/edit-profile')}
        variant="secondary"
      />
      <Button
        title="Profil fitness"
        onPress={() => router.push('/edit-fitness')}
        variant="secondary"
      />
      <Button
        title="Appareils connectés"
        onPress={() => router.push('/wearables')}
        variant="secondary"
      />
      {(user?.role === 'PARTNER' || user?.role === 'ADMIN') && (
        <Button
          title="Espace partenaire"
          onPress={() => router.push('/partner/dashboard')}
          variant="secondary"
        />
      )}
      <Button title="Se déconnecter" onPress={handleLogout} variant="ghost" />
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
  profileCard: {
    gap: kineticTokens.spacing.xs,
  },
  statsRow: {
    flexDirection: 'row',
    gap: kineticTokens.spacing.md,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: kineticTokens.spacing.xs,
  },
  statValue: {
    color: kineticTokens.colors.primary,
  },
  bookingCard: {
    gap: kineticTokens.spacing.sm,
  },
  bookingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
