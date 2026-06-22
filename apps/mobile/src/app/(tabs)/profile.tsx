import { View, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import { useAuthStore } from '../../stores/auth';
import { logout, getWallet } from '../../lib/auth';
import { useWalletStore } from '../../stores/wallet';
import { useEffect } from 'react';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout: logoutStore } = useAuthStore();
  const { balance, setBalance } = useWalletStore();

  useEffect(() => {
    getWallet()
      .then(wallet => setBalance(wallet.balance))
      .catch(() => {});
  }, [setBalance]);

  async function handleLogout() {
    await logout();
    logoutStore();
    router.replace('/login');
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Profil</Typography>

      <Card style={styles.profileCard}>
        <Typography variant="title">{user?.firstName ?? user?.email ?? 'Utilisateur'}</Typography>
        <Typography variant="caption">{user?.email}</Typography>
      </Card>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Typography variant="display" style={styles.statValue}>
            12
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

      <Button title="Recharger mes crédits" onPress={() => router.push('/purchase-credits')} />
      <Button title="Modifier le profil" onPress={() => {}} variant="secondary" />
      <Button title="Se déconnecter" onPress={handleLogout} variant="ghost" />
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
});
