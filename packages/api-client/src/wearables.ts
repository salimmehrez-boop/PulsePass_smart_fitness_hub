import { api } from './client';

export type WearableProvider = 'APPLE_HEALTH' | 'GOOGLE_HEALTH_CONNECT' | 'GARMIN' | 'FITBIT' | 'STRAVA';
export type WearableMetric = 'STEPS' | 'ACTIVE_MINUTES' | 'CALORIES_BURNED' | 'WORKOUTS' | 'DISTANCE_METERS';

export interface WearableConnection {
  provider: WearableProvider;
  connected: boolean;
  scopes: string[];
  lastSyncAt: string | null;
}

export interface WearableStats {
  date: string;
  metrics: { metric: WearableMetric; value: number; source: string }[];
}

export async function getWearables(): Promise<WearableConnection[]> {
  return api.get('/wearables') as Promise<WearableConnection[]>;
}

export async function connectWearable(provider: WearableProvider): Promise<WearableConnection> {
  return api.post('/wearables', { provider, connected: true }) as Promise<WearableConnection>;
}

export async function disconnectWearable(provider: WearableProvider): Promise<void> {
  await api.delete(`/wearables/${provider}`);
}

export async function syncWearableData(points: { provider: WearableProvider; date: string; metric: WearableMetric; value: number }[]): Promise<void> {
  await api.post('/wearables/sync', { points });
}

export async function getWearableStats(date?: string): Promise<WearableStats[]> {
  const q = date ? `?date=${date}` : '';
  return api.get(`/wearables/stats${q}`) as Promise<WearableStats[]>;
}

export async function getHealthScore(): Promise<{ score: number; maxScore: number }> {
  return api.get('/wearables/health-score') as Promise<{ score: number; maxScore: number }>;
}
