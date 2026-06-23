import { useEffect, useState } from 'react';
import { View, StyleSheet, ScrollView, ActivityIndicator, Platform } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { Typography, Button, Card, kineticTokens } from '@pulsepass/ui';
import {
  getWearableConnections,
  getWearableStats,
  getHealthScore,
  calculateLocalHealthScore,
  PROVIDER_LABELS,
  PROVIDER_DESCRIPTIONS,
  type WearableProvider,
  type HealthScoreResponse,
} from '../lib/health';
import { useHealthProvider } from '../hooks/useHealthProvider';

const LEVEL_COLORS: Record<HealthScoreResponse['level'], string> = {
  EXCELLENT: kineticTokens.colors.success,
  GOOD: kineticTokens.colors.primary,
  FAIR: '#f5a623',
  LOW: kineticTokens.colors.error,
};

const LEVEL_LABELS: Record<HealthScoreResponse['level'], string> = {
  EXCELLENT: 'Excellent',
  GOOD: 'Bien',
  FAIR: 'Moyen',
  LOW: 'Faible',
};

function ScoreRing({ score, level }: { score: number; level: HealthScoreResponse['level'] }) {
  const color = LEVEL_COLORS[level];
  return (
    <View style={styles.scoreRingWrapper}>
      <View style={[styles.scoreRing, { borderColor: color }]}>
        <Typography variant="display" style={styles.scoreNumber} color={color}>
          {score}
        </Typography>
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          / 100
        </Typography>
      </View>
      <Typography variant="label" color={color}>
        {LEVEL_LABELS[level]}
      </Typography>
    </View>
  );
}

const PROVIDERS: WearableProvider[] = Platform.select({
  ios: ['APPLE_HEALTH', 'GARMIN', 'FITBIT'],
  android: ['GOOGLE_HEALTH_CONNECT', 'GARMIN', 'FITBIT'],
  default: ['GARMIN', 'FITBIT'],
});

function ProviderRow({
  provider,
  serverConnected,
  onConnectionChange,
}: {
  provider: WearableProvider;
  serverConnected: boolean;
  onConnectionChange: () => void;
}) {
  const { isAvailable, isAuthorized, isLoading, error, requestAuthorization, disconnect } =
    useHealthProvider(provider);
  const [localStats, setLocalStats] = useState<string | null>(null);

  const connected = isAuthorized || serverConnected;

  useEffect(() => {
    if (connected && (provider === 'APPLE_HEALTH' || provider === 'GOOGLE_HEALTH_CONNECT')) {
      // Native stats read is available through the hook, but we rely on server stats for display.
      setLocalStats(null);
    }
  }, [connected, provider]);

  async function handlePress() {
    if (connected) {
      await disconnect();
    } else if (provider === 'APPLE_HEALTH' || provider === 'GOOGLE_HEALTH_CONNECT') {
      await requestAuthorization();
    }
    onConnectionChange();
  }

  const isNative = provider === 'APPLE_HEALTH' || provider === 'GOOGLE_HEALTH_CONNECT';
  const unavailable = isNative && !isAvailable;

  return (
    <Card style={styles.providerCard}>
      <View style={styles.providerHeader}>
        <View style={styles.providerInfo}>
          <Typography variant="title">{PROVIDER_LABELS[provider]}</Typography>
          <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
            {PROVIDER_DESCRIPTIONS[provider]}
          </Typography>
        </View>
        <Typography
          variant="label"
          color={connected ? kineticTokens.colors.success : kineticTokens.colors.error}
        >
          {connected ? 'Connecté' : 'Déconnecté'}
        </Typography>
      </View>

      {error && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          {error}
        </Typography>
      )}

      {localStats && (
        <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
          {localStats}
        </Typography>
      )}

      <Button
        title={
          isLoading
            ? 'Chargement...'
            : connected
              ? 'Déconnecter'
              : isNative
                ? 'Autoriser'
                : 'Connecter (OAuth)'
        }
        onPress={handlePress}
        disabled={isLoading || unavailable}
        variant={connected ? 'ghost' : 'secondary'}
      />

      {unavailable && (
        <Typography variant="caption" color={kineticTokens.colors.error}>
          Non disponible sur cet appareil.
        </Typography>
      )}
    </Card>
  );
}

export default function WearablesScreen() {
  const today = new Date().toISOString().split('T')[0];
  const {
    data: connections,
    isLoading: isLoadingConnections,
    refetch,
  } = useQuery({
    queryKey: ['wearables', 'connections'],
    queryFn: getWearableConnections,
  });

  const { data: stats } = useQuery({
    queryKey: ['wearables', 'stats', today],
    queryFn: () => getWearableStats(today),
  });

  const { data: serverScore } = useQuery({
    queryKey: ['wearables', 'health-score'],
    queryFn: getHealthScore,
    retry: false,
  });

  // Use server score (7-day) when available, fall back to local 1-day calc
  const healthScore = serverScore ?? (stats ? calculateLocalHealthScore(stats.totals) : null);

  function isServerConnected(provider: WearableProvider) {
    return connections?.some(c => c.provider === provider && c.connected) ?? false;
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Typography variant="headline">Appareils connectés</Typography>

      {healthScore && (
        <Card style={styles.scoreCard}>
          <Typography variant="title">
            {`Score de forme${!serverScore ? " (aujourd'hui)" : ' (7 jours)'}`}
          </Typography>
          <View style={styles.scoreRow}>
            <ScoreRing score={healthScore.score} level={healthScore.level} />
            <View style={styles.scoreComponents}>
              {healthScore.components.map(c => (
                <View key={c.label} style={styles.componentRow}>
                  <Typography
                    variant="caption"
                    color={kineticTokens.colors['on-surface-variant']}
                    style={styles.componentLabel}
                  >
                    {c.label}
                  </Typography>
                  <View style={styles.componentBarTrack}>
                    <View
                      style={[
                        styles.componentBarFill,
                        { width: `${Math.round((c.score / c.maxScore) * 100)}%` },
                      ]}
                    />
                  </View>
                  <Typography
                    variant="caption"
                    color={kineticTokens.colors.primary}
                    style={styles.componentScore}
                  >
                    {c.score}/{c.maxScore}
                  </Typography>
                </View>
              ))}
            </View>
          </View>
          {!serverScore && (
            <Typography variant="caption" color={kineticTokens.colors['on-surface-variant']}>
              Score estimé depuis les données du jour. Synchronisez pour un score 7 jours.
            </Typography>
          )}
        </Card>
      )}

      {stats && (
        <Card style={styles.statsCard}>
          <Typography variant="title">Aujourd'hui</Typography>
          <View style={styles.statsRow}>
            <View style={styles.statCell}>
              <Typography variant="display" style={styles.statValue}>
                {stats.totals.steps}
              </Typography>
              <Typography variant="caption">Pas</Typography>
            </View>
            <View style={styles.statCell}>
              <Typography variant="display" style={styles.statValue}>
                {stats.totals.caloriesBurned}
              </Typography>
              <Typography variant="caption">Kcal</Typography>
            </View>
            <View style={styles.statCell}>
              <Typography variant="display" style={styles.statValue}>
                {stats.totals.workouts}
              </Typography>
              <Typography variant="caption">Séances</Typography>
            </View>
          </View>
        </Card>
      )}

      {isLoadingConnections ? (
        <ActivityIndicator color={kineticTokens.colors.primary} />
      ) : (
        PROVIDERS.map(provider => (
          <ProviderRow
            key={provider}
            provider={provider}
            serverConnected={isServerConnected(provider)}
            onConnectionChange={refetch}
          />
        ))
      )}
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
  scoreCard: {
    gap: kineticTokens.spacing.md,
  },
  scoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: kineticTokens.spacing.lg,
  },
  scoreRingWrapper: {
    alignItems: 'center',
    gap: kineticTokens.spacing.xs,
  },
  scoreRing: {
    width: 80,
    height: 80,
    borderRadius: 40,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 28,
    lineHeight: 32,
  },
  scoreComponents: {
    flex: 1,
    gap: kineticTokens.spacing.sm,
  },
  componentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: kineticTokens.spacing.xs,
  },
  componentLabel: {
    width: 80,
    fontSize: 10,
  },
  componentBarTrack: {
    flex: 1,
    height: 6,
    backgroundColor: kineticTokens.colors['surface-container-high'],
    borderRadius: kineticTokens.radius.full,
    overflow: 'hidden',
  },
  componentBarFill: {
    height: '100%',
    backgroundColor: kineticTokens.colors.primary,
    borderRadius: kineticTokens.radius.full,
  },
  componentScore: {
    width: 30,
    textAlign: 'right',
    fontSize: 10,
  },
  statsCard: {
    gap: kineticTokens.spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statCell: {
    alignItems: 'center',
    gap: kineticTokens.spacing.xs,
  },
  statValue: {
    color: kineticTokens.colors.primary,
  },
  providerCard: {
    gap: kineticTokens.spacing.md,
  },
  providerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  providerInfo: {
    flex: 1,
    gap: kineticTokens.spacing.xs,
  },
});
