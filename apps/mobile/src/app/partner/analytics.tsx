import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import {
  getPartnerAnalytics,
  type PartnerAnalytics,
  type PartnerDailyCheckIn,
} from '../../lib/auth';

const PERIOD_OPTIONS = [7, 14, 30] as const;
type Period = (typeof PERIOD_OPTIONS)[number];

const ACTIVITY_LABELS: Record<string, string> = {
  YOGA: 'Yoga',
  PADEL: 'Padel',
  SWIMMING: 'Natation',
  CROSSFIT: 'CrossFit',
  RUNNING: 'Running',
  PILATES: 'Pilates',
  MUSCULATION: 'Muscu',
  BOXING: 'Boxe',
  DANCE: 'Danse',
};

function TrendBadge({ value }: { value: number }) {
  const up = value >= 0;
  return (
    <View style={[styles.trendBadge, { backgroundColor: up ? '#1a3300' : '#3d0007' }]}>
      <Typography
        variant="label"
        color={up ? kineticTokens.colors.success : kineticTokens.colors.error}
      >
        {up ? '+' : ''}
        {value}%
      </Typography>
    </View>
  );
}

function BarChart({ data }: { data: PartnerDailyCheckIn[] }) {
  const maxCount = Math.max(...data.map(d => d.count), 1);

  return (
    <View style={styles.barChart}>
      {data.map((d, i) => {
        const heightPct = d.count / maxCount;
        const label = new Date(d.date).toLocaleDateString('fr-FR', {
          day: 'numeric',
          month: 'short',
        });
        const showLabel = data.length <= 14 || i % Math.ceil(data.length / 7) === 0;
        return (
          <View key={d.date} style={styles.barCol}>
            <View style={styles.barWrapper}>
              <View
                style={[
                  styles.bar,
                  {
                    height: Math.max(heightPct * 100, d.count > 0 ? 4 : 0),
                    backgroundColor:
                      d.count > 0
                        ? kineticTokens.colors.primary
                        : kineticTokens.colors['surface-container-high'],
                  },
                ]}
              />
            </View>
            {showLabel && (
              <Typography
                variant="caption"
                style={styles.barLabel}
                color={kineticTokens.colors['on-surface-variant']}
              >
                {label}
              </Typography>
            )}
          </View>
        );
      })}
    </View>
  );
}

function ActivityBar({
  item,
  max,
}: {
  item: { activityType: string; count: number; percentage: number };
  max: number;
}) {
  return (
    <View style={styles.activityRow}>
      <Typography
        variant="label"
        style={styles.activityLabel}
        color={kineticTokens.colors['on-surface-variant']}
      >
        {ACTIVITY_LABELS[item.activityType] ?? item.activityType}
      </Typography>
      <View style={styles.activityBarTrack}>
        <View style={[styles.activityBarFill, { width: `${(item.count / max) * 100}%` }]} />
      </View>
      <Typography variant="label" color={kineticTokens.colors.primary} style={styles.activityCount}>
        {item.count}
      </Typography>
    </View>
  );
}

export default function PartnerAnalyticsScreen() {
  const [period, setPeriod] = useState<Period>(30);
  const [data, setData] = useState<PartnerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);
    getPartnerAnalytics(period)
      .then(setData)
      .catch(() => setError('Impossible de charger les analytics.'))
      .finally(() => setLoading(false));
  }, [period]);

  const maxActivity = data ? Math.max(...data.activityBreakdown.map(a => a.count), 1) : 1;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Typography variant="headline">Analytics</Typography>
        <View style={styles.periodRow}>
          {PERIOD_OPTIONS.map(p => (
            <TouchableOpacity
              key={p}
              onPress={() => setPeriod(p)}
              style={[styles.periodBtn, period === p && styles.periodBtnActive]}
            >
              <Typography
                variant="label"
                color={
                  period === p
                    ? kineticTokens.colors['on-primary']
                    : kineticTokens.colors['on-surface-variant']
                }
              >
                {p}j
              </Typography>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}
      {loading && <Typography variant="caption">Chargement...</Typography>}

      {data && (
        <>
          {/* Trends */}
          <View style={styles.trendsRow}>
            <Card style={styles.trendCard}>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Check-ins
              </Typography>
              <Typography variant="title">
                {data.dailyCheckIns.reduce((s, d) => s + d.count, 0)}
              </Typography>
              <TrendBadge value={data.trends.checkInsChange} />
            </Card>
            <Card style={styles.trendCard}>
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Revenus
              </Typography>
              <Typography variant="title">
                {data.dailyCheckIns.reduce((s, d) => s + d.revenue, 0)} CR
              </Typography>
              <TrendBadge value={data.trends.revenueChange} />
            </Card>
          </View>

          {/* Daily bar chart */}
          <Card style={styles.section}>
            <Typography variant="title">Check-ins par jour</Typography>
            {data.dailyCheckIns.every(d => d.count === 0) ? (
              <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
                Aucun check-in sur la période.
              </Typography>
            ) : (
              <BarChart data={data.dailyCheckIns} />
            )}
          </Card>

          {/* Activity breakdown */}
          {data.activityBreakdown.length > 0 && (
            <Card style={styles.section}>
              <Typography variant="title">Répartition par activité</Typography>
              {data.activityBreakdown.map(item => (
                <ActivityBar key={item.activityType} item={item} max={maxActivity} />
              ))}
            </Card>
          )}

          {/* Facility ranking */}
          {data.facilities.length > 1 && (
            <Card style={styles.section}>
              <Typography variant="title">Performance par salle</Typography>
              {data.facilities.map((f, i) => (
                <View key={f.id} style={styles.facilityRow}>
                  <Typography variant="label" color={kineticTokens.colors['on-surface-variant']}>
                    #{i + 1}
                  </Typography>
                  <View style={styles.facilityInfo}>
                    <Typography variant="body">{f.name}</Typography>
                    <Typography
                      variant="caption"
                      color={kineticTokens.colors['on-surface-variant']}
                    >
                      {f.checkIns} check-ins · {f.revenue} CR
                    </Typography>
                  </View>
                </View>
              ))}
            </Card>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: kineticTokens.colors.background },
  content: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  periodRow: { flexDirection: 'row', gap: kineticTokens.spacing.xs },
  periodBtn: {
    paddingHorizontal: kineticTokens.spacing.sm,
    paddingVertical: kineticTokens.spacing.xs,
    borderRadius: kineticTokens.radius.md,
    backgroundColor: kineticTokens.colors['surface-container'],
  },
  periodBtnActive: { backgroundColor: kineticTokens.colors.primary },
  trendsRow: { flexDirection: 'row', gap: kineticTokens.spacing.md },
  trendCard: { flex: 1, gap: kineticTokens.spacing.xs },
  trendBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: kineticTokens.spacing.xs,
    paddingVertical: 2,
    borderRadius: kineticTokens.radius.sm,
  },
  section: { gap: kineticTokens.spacing.md },
  // Bar chart
  barChart: { flexDirection: 'row', alignItems: 'flex-end', height: 120, gap: 3 },
  barCol: { flex: 1, alignItems: 'center', gap: kineticTokens.spacing.xs },
  barWrapper: { flex: 1, width: '100%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: kineticTokens.radius.sm },
  barLabel: { fontSize: 9, textAlign: 'center' },
  // Activity breakdown
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: kineticTokens.spacing.sm },
  activityLabel: { width: 56, fontSize: 10 },
  activityBarTrack: {
    flex: 1,
    height: 8,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    borderRadius: kineticTokens.radius.full,
    overflow: 'hidden',
  },
  activityBarFill: {
    height: '100%',
    backgroundColor: kineticTokens.colors.primary,
    borderRadius: kineticTokens.radius.full,
  },
  activityCount: { width: 28, textAlign: 'right', fontSize: 11 },
  // Facility ranking
  facilityRow: { flexDirection: 'row', alignItems: 'center', gap: kineticTokens.spacing.md },
  facilityInfo: { flex: 1, gap: 2 },
});
