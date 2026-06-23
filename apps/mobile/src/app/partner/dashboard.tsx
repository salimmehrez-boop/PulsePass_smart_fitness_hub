import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { Card, Typography, Button, kineticTokens } from '@pulsepass/ui';
import { getPartnerDashboard, type PartnerDashboardMetric } from '../../lib/auth';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
  });
}

export default function PartnerDashboardScreen() {
  const router = useRouter();
  const [metrics, setMetrics] = useState<PartnerDashboardMetric[]>([]);
  const [periodStart, setPeriodStart] = useState<string>('');
  const [periodEnd, setPeriodEnd] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getPartnerDashboard()
      .then(data => {
        setMetrics(data.metrics);
        setPeriodStart(data.periodStart);
        setPeriodEnd(data.periodEnd);
      })
      .catch(() => setError('Impossible de charger le dashboard.'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Typography variant="headline">Espace Partenaire</Typography>
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          {formatDate(periodStart)} - {formatDate(periodEnd)}
        </Typography>
      </View>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      {loading && <Typography variant="caption">Chargement...</Typography>}

      {!loading && metrics.length === 0 && (
        <Card style={styles.emptyCard}>
          <Typography variant="body">Aucune salle rattachée à votre compte.</Typography>
        </Card>
      )}

      {metrics.map(metric => (
        <Card key={metric.facilityId} style={styles.facilityCard}>
          <Typography variant="title" style={styles.facilityName}>
            {metric.facilityName}
          </Typography>

          <View style={styles.metricsGrid}>
            <Metric label="Revenus" value={`${metric.revenueCredits} CR`} />
            <Metric label="Check-ins" value={String(metric.checkedInBookings)} />
            <Metric label="Réservations" value={String(metric.totalBookings)} />
            <Metric label="Remplissage" value={`${metric.fillRate}%`} />
            <Metric label="No-shows" value={String(metric.noShows)} />
            <Metric label="Membres actifs" value={String(metric.activeMembers)} />
            <Metric label="Créneaux à venir" value={String(metric.upcomingSlots)} />
          </View>
        </Card>
      ))}

      <View style={styles.actions}>
        <Button title="Analytics" onPress={() => router.push('/partner/analytics')} />
        <Button
          title="Gérer les créneaux"
          onPress={() => router.push('/partner/slots')}
          variant="secondary"
        />
        <Button
          title="Check-ins du jour"
          onPress={() => router.push('/partner/check-ins')}
          variant="secondary"
        />
        <Button
          title="Versements"
          onPress={() => router.push('/partner/payouts')}
          variant="secondary"
        />
        <Button
          title="Paramètres des salles"
          onPress={() => router.push('/partner/facilities')}
          variant="ghost"
        />
      </View>
    </ScrollView>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.metric}>
      <Typography variant="display" style={styles.metricValue}>
        {value}
      </Typography>
      <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
        {label}
      </Typography>
    </View>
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
  header: {
    gap: kineticTokens.spacing.xs,
  },
  facilityCard: {
    gap: kineticTokens.spacing.md,
  },
  facilityName: {
    color: kineticTokens.colors.primary,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: kineticTokens.spacing.md,
  },
  metric: {
    width: '30%',
    alignItems: 'center',
    gap: kineticTokens.spacing.xs,
  },
  metricValue: {
    color: kineticTokens.colors['on-surface'],
    fontSize: 20,
  },
  emptyCard: {
    alignItems: 'center',
    padding: kineticTokens.spacing.xl,
  },
  actions: {
    gap: kineticTokens.spacing.md,
  },
});
