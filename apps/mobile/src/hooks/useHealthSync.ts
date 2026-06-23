import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthStore } from '../stores/auth';
import {
  getWearableConnections,
  syncWearableData,
  buildDataPoints,
  type WearableDataPointInput,
} from '../lib/health';
import { useHealthProvider } from './useHealthProvider';

const SYNC_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

interface UseHealthSyncResult {
  error: string | null;
  isLoading: boolean;
  lastSyncAt: Date | null;
  sync: () => Promise<void>;
}

export function useHealthSync(): UseHealthSyncResult {
  const { isAuthenticated } = useAuthStore();
  const appleHealth = useHealthProvider('APPLE_HEALTH');
  const googleHealth = useHealthProvider('GOOGLE_HEALTH_CONNECT');
  const [isLoading, setIsLoading] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);

  const sync = useCallback(async () => {
    if (!isAuthenticated) return;

    setIsLoading(true);
    setError(null);

    try {
      const connections = await getWearableConnections();
      const date = new Date().toISOString().split('T')[0];
      const allPoints: WearableDataPointInput[] = [];

      for (const connection of connections) {
        if (!connection.connected) continue;

        if (connection.provider === 'APPLE_HEALTH' && appleHealth.isAuthorized) {
          const stats = await appleHealth.readTodayStats();
          allPoints.push(...buildDataPoints('APPLE_HEALTH', date, stats));
        }

        if (connection.provider === 'GOOGLE_HEALTH_CONNECT' && googleHealth.isAuthorized) {
          const stats = await googleHealth.readTodayStats();
          allPoints.push(...buildDataPoints('GOOGLE_HEALTH_CONNECT', date, stats));
        }
      }

      if (allPoints.length > 0) {
        await syncWearableData(allPoints);
      }

      setLastSyncAt(new Date());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, appleHealth, googleHealth]);

  const syncRef = useRef(sync);
  syncRef.current = sync;

  useEffect(() => {
    if (!isAuthenticated) return;

    syncRef.current().catch(() => {});

    const interval = setInterval(() => {
      syncRef.current().catch(() => {});
    }, SYNC_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  return { sync, isLoading, lastSyncAt, error };
}
