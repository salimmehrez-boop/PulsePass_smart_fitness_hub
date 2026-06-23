import { api } from './api';

export type WearableProvider = 'APPLE_HEALTH' | 'GOOGLE_HEALTH_CONNECT' | 'GARMIN' | 'FITBIT';

export interface WearableConnection {
  id: string;
  provider: WearableProvider;
  connected: boolean;
  scopes: string[];
  lastSyncedAt: string | null;
  createdAt: string;
}

export interface WearableStats {
  steps: number;
  activeMinutes: number;
  caloriesBurned: number;
  workouts: number;
  distanceMeters: number;
}

export interface WearableStatsResponse {
  date: string;
  sources: Partial<Record<WearableProvider, WearableStats>>;
  totals: WearableStats;
}

export interface ConnectWearableInput {
  provider: WearableProvider;
  connected: boolean;
  scopes?: string[];
}

export interface WearableDataPointInput {
  provider: WearableProvider;
  date: string;
  metric: 'STEPS' | 'ACTIVE_MINUTES' | 'CALORIES_BURNED' | 'WORKOUTS' | 'DISTANCE_METERS';
  value: number;
  source?: string;
}

export async function getWearableConnections(): Promise<WearableConnection[]> {
  return (await api.get('/wearables')) as WearableConnection[];
}

export async function connectWearable(input: ConnectWearableInput): Promise<WearableConnection> {
  return (await api.post('/wearables', input)) as WearableConnection;
}

export async function disconnectWearable(provider: WearableProvider): Promise<void> {
  await api.delete(`/wearables/${provider}`);
}

export async function getWearableStats(date: string): Promise<WearableStatsResponse> {
  return (await api.get(`/wearables/stats?date=${date}`)) as WearableStatsResponse;
}

export async function syncWearableData(
  points: WearableDataPointInput[]
): Promise<{ synced: number }> {
  return (await api.post('/wearables/sync', { points })) as { synced: number };
}

export const PROVIDER_LABELS: Record<WearableProvider, string> = {
  APPLE_HEALTH: 'Apple Health',
  GOOGLE_HEALTH_CONNECT: 'Google Health Connect',
  GARMIN: 'Garmin Connect',
  FITBIT: 'Fitbit',
};

export const PROVIDER_DESCRIPTIONS: Record<WearableProvider, string> = {
  APPLE_HEALTH: 'Données iPhone / Apple Watch',
  GOOGLE_HEALTH_CONNECT: 'Données Android / montres connectées',
  GARMIN: 'Synchronisation Garmin Connect',
  FITBIT: 'Synchronisation Fitbit',
};

export interface HealthScoreComponent {
  label: string;
  score: number;
  maxScore: number;
  value: number;
  goal: number;
  unit: string;
}

export interface HealthScoreResponse {
  score: number;
  level: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'LOW';
  components: HealthScoreComponent[];
  periodDays: number;
  basedOnDays: number;
}

export async function getHealthScore(): Promise<HealthScoreResponse> {
  return (await api.get('/wearables/health-score')) as HealthScoreResponse;
}

export function buildDataPoints(
  provider: 'APPLE_HEALTH' | 'GOOGLE_HEALTH_CONNECT',
  date: string,
  stats: WearableStats
): WearableDataPointInput[] {
  return (
    [
      { provider, date, metric: 'STEPS' as const, value: stats.steps, source: provider },
      { provider, date, metric: 'ACTIVE_MINUTES' as const, value: stats.activeMinutes, source: provider },
      { provider, date, metric: 'CALORIES_BURNED' as const, value: stats.caloriesBurned, source: provider },
      { provider, date, metric: 'WORKOUTS' as const, value: stats.workouts, source: provider },
      { provider, date, metric: 'DISTANCE_METERS' as const, value: stats.distanceMeters, source: provider },
    ] as WearableDataPointInput[]
  ).filter(p => p.value > 0);
}

/**
 * Calcul local du score de forme à partir des stats du jour — fallback offline.
 */
export function calculateLocalHealthScore(stats: WearableStats): HealthScoreResponse {
  const clamp = (v: number) => Math.min(v, 1);
  const components: HealthScoreComponent[] = [
    {
      label: 'Pas quotidiens',
      score: Math.round(clamp(stats.steps / 8000) * 35),
      maxScore: 35,
      value: stats.steps,
      goal: 8000,
      unit: 'pas/jour',
    },
    {
      label: 'Minutes actives',
      score: Math.round(clamp(stats.activeMinutes / 30) * 30),
      maxScore: 30,
      value: stats.activeMinutes,
      goal: 30,
      unit: 'min/jour',
    },
    {
      label: 'Calories brûlées',
      score: Math.round(clamp(stats.caloriesBurned / 500) * 20),
      maxScore: 20,
      value: stats.caloriesBurned,
      goal: 500,
      unit: 'kcal/jour',
    },
    {
      label: 'Séances',
      score: stats.workouts >= 1 ? 15 : 0,
      maxScore: 15,
      value: stats.workouts,
      goal: 1,
      unit: 'séance/jour',
    },
  ];
  const score = components.reduce((s, c) => s + c.score, 0);
  const level =
    score >= 85
      ? ('EXCELLENT' as const)
      : score >= 65
        ? ('GOOD' as const)
        : score >= 40
          ? ('FAIR' as const)
          : ('LOW' as const);

  return { score, level, components, periodDays: 1, basedOnDays: 1 };
}
