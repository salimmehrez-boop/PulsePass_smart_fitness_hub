import { api } from './client';

export interface StravaStatus {
  connected: boolean;
  athleteName: string | null;
  lastSyncAt: string | null;
}

export async function getStravaStatus(): Promise<StravaStatus> {
  return api.get('/strava/status') as Promise<StravaStatus>;
}

export async function connectStrava(): Promise<{ authUrl: string }> {
  return api.get('/strava/connect') as Promise<{ authUrl: string }>;
}

export async function syncStrava(): Promise<void> {
  await api.post('/strava/sync');
}

export async function disconnectStrava(): Promise<void> {
  await api.delete('/strava/disconnect');
}
