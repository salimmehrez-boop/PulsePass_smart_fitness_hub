import { useCallback, useState } from 'react';
import type { ComponentProps } from 'react';
import { View, StyleSheet, FlatList, ActivityIndicator, RefreshControl } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { getTransactions, getWallet, type Transaction } from '../lib/auth';
import { useWalletStore } from '../stores/wallet';
import { AppHeader } from '../components/AppHeader';


type TransactionMeta = {
  label: string;
  sign: '+' | '-';
  color: string;
  icon: ComponentProps<typeof MaterialIcons>['name'];
};

const TX_META: Record<string, TransactionMeta> = {
  CREDIT: {
    label: 'Crédit wallet',
    sign: '+',
    color: kineticTokens.colors.success,
    icon: 'account-balance-wallet',
  },
  PURCHASE: {
    label: 'Recharge',
    sign: '+',
    color: kineticTokens.colors.success,
    icon: 'arrow-upward',
  },
  DEBIT: {
    label: 'Séance',
    sign: '-',
    color: kineticTokens.colors.error,
    icon: 'arrow-downward',
  },
  REFUND: {
    label: 'Remboursement',
    sign: '+',
    color: kineticTokens.colors.primary,
    icon: 'undo',
  },
  BONUS: {
    label: 'Bonus badge',
    sign: '+',
    color: kineticTokens.colors.tertiary,
    icon: 'star',
  },
};

function formatDate(iso: string): string {
  const date = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return `Aujourd'hui, ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return `Hier, ${date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return date.toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined,
    hour: '2-digit',
    minute: '2-digit',
  });
}

function TransactionRow({ item }: { item: Transaction }) {
  const meta = TX_META[item.type] ?? {
    label: item.type,
    sign: '+' as const,
    color: kineticTokens.colors['on-surface'],
    icon: 'radio-button-unchecked',
  };

  return (
    <View style={styles.row}>
      <View style={[styles.iconBadge, { backgroundColor: meta.color + '22' }]}>
        <MaterialIcons name={meta.icon} size={18} color={meta.color} />
      </View>

      <View style={styles.rowContent}>
        <Typography variant="label">{meta.label}</Typography>
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          {formatDate(item.createdAt)}
          {item.fundingSource
            ? ` · ${item.fundingSource === 'EMPLOYER' ? 'Entreprise' : item.fundingSource === 'EMPLOYEE' ? 'Personnel' : 'Bonus'}`
            : ''}
        </Typography>
      </View>

      <Typography variant="label" color={meta.color}>
        {meta.sign}{item.amount} CR
      </Typography>
    </View>
  );
}

export default function WalletHistoryScreen() {
  const { balance, employerBalance, employeeBalance, promotionalBalance, setWallet } = useWalletStore();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const [data, wallet] = await Promise.all([getTransactions(), getWallet()]);
      setTransactions(data);
      setWallet(wallet);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [setWallet]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const totalIn = transactions
    .filter(t => t.type === 'PURCHASE' || t.type === 'REFUND' || t.type === 'BONUS')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalOut = transactions
    .filter(t => t.type === 'DEBIT')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <View style={styles.screen}>
      <AppHeader title="Wallet" />

      {/* Solde + stats */}
      <Card style={styles.balanceCard}>
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          Solde actuel
        </Typography>
        <Typography variant="display" color={kineticTokens.colors.primary}>
          {balance} CR
        </Typography>
        <View style={styles.statsRow}>
          <WalletSource label="Entreprise" value={employerBalance} />
          <WalletSource label="Personnel" value={employeeBalance} />
          <WalletSource label="Bonus" value={promotionalBalance} />
        </View>
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
              Total rechargé
            </Typography>
            <Typography variant="label" color={kineticTokens.colors.success}>
              +{totalIn} CR
            </Typography>
          </View>
          <View style={styles.divider} />
          <View style={styles.stat}>
            <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
              Total dépensé
            </Typography>
            <Typography variant="label" color={kineticTokens.colors.error}>
              -{totalOut} CR
            </Typography>
          </View>
        </View>
      </Card>

      {loading ? (
        <ActivityIndicator color={kineticTokens.colors.primary} style={styles.loader} />
      ) : (
        <FlatList
          data={transactions}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.list}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => { setRefreshing(true); load(true); }}
              tintColor={kineticTokens.colors.primary}
            />
          }
          ListHeaderComponent={
            transactions.length > 0 ? (
              <Typography
                variant="label"
                color={kineticTokens.colors['on-surface-variant']}
                style={styles.listHeader}
              >
                HISTORIQUE
              </Typography>
            ) : null
          }
          ListEmptyComponent={
            <Typography
              variant="body"
              color={kineticTokens.colors['on-surface-variant']}
              style={styles.empty}
            >
              Aucune transaction pour le moment.
            </Typography>
          }
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          renderItem={({ item }) => <TransactionRow item={item} />}
        />
      )}
    </View>
  );
}

function WalletSource({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.stat}>
      <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
        {label}
      </Typography>
      <Typography variant="label" color={kineticTokens.colors['on-surface']}>
        {value} MAD
      </Typography>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  balanceCard: {
    margin: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: kineticTokens.spacing.sm,
    gap: kineticTokens.spacing.md,
  },
  stat: { flex: 1, gap: 2 },
  divider: {
    width: 1,
    height: 32,
    backgroundColor: kineticTokens.colors['surface-container-high'],
  },
  loader: { marginTop: kineticTokens.spacing.xl },
  list: {
    paddingHorizontal: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  listHeader: { marginBottom: kineticTokens.spacing.md },
  empty: { textAlign: 'center', marginTop: kineticTokens.spacing.xl },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: kineticTokens.spacing.md,
    paddingVertical: kineticTokens.spacing.sm,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: kineticTokens.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowContent: { flex: 1, gap: 2 },
  separator: {
    height: 1,
    backgroundColor: kineticTokens.colors['surface-container-low'],
  },
});
