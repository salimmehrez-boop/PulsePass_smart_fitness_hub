import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, Share, Alert } from 'react-native';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import { getPartnerPayouts, exportPartnerPayoutsCsv, type PartnerPayout } from '../../lib/auth';

export default function PartnerPayoutsScreen() {
  const [payouts, setPayouts] = useState<PartnerPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleExportCsv() {
    setExporting(true);
    try {
      const csv = await exportPartnerPayoutsCsv();
      await Share.share({ message: csv, title: 'Versements PulsePass' });
    } catch {
      Alert.alert('Erreur', "Impossible d'exporter les versements.");
    } finally {
      setExporting(false);
    }
  }

  useEffect(() => {
    getPartnerPayouts()
      .then(setPayouts)
      .catch(() => setError('Impossible de charger les versements.'))
      .finally(() => setLoading(false));
  }, []);

  const totalCredits = payouts.reduce((sum, p) => sum + p.totalCredits, 0);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.headerRow}>
        <Typography variant="headline">Versements</Typography>
        <Button
          title={exporting ? '...' : 'CSV'}
          onPress={handleExportCsv}
          variant="secondary"
          disabled={exporting || loading || payouts.length === 0}
          style={styles.exportBtn}
        />
      </View>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      {loading && <Typography variant="caption">Chargement...</Typography>}

      <Card style={styles.summaryCard}>
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          Total crédits à reverser
        </Typography>
        <Typography variant="display" style={styles.totalValue}>
          {totalCredits} CR
        </Typography>
      </Card>

      {!loading && payouts.length === 0 && (
        <Card style={styles.emptyCard}>
          <Typography variant="body">Aucun versement en attente.</Typography>
        </Card>
      )}

      {payouts.map(payout => (
        <Card key={payout.facilityId} style={styles.payoutCard}>
          <Typography variant="title">{payout.facilityName}</Typography>
          <View style={styles.row}>
            <Typography variant="body" color={kineticTokens.colors['on-surface-variant']}>
              {payout.checkedInBookings} séances réalisées
            </Typography>
            <Typography variant="label" color={kineticTokens.colors.primary}>
              {payout.totalCredits} CR
            </Typography>
          </View>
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  exportBtn: {
    paddingVertical: kineticTokens.spacing.xs,
    paddingHorizontal: kineticTokens.spacing.md,
    minHeight: 36,
  },
  summaryCard: {
    alignItems: 'center',
    gap: kineticTokens.spacing.sm,
  },
  totalValue: {
    color: kineticTokens.colors.primary,
  },
  payoutCard: {
    gap: kineticTokens.spacing.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    padding: kineticTokens.spacing.xl,
  },
});
