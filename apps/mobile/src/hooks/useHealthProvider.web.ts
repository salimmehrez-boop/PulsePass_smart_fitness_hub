import { useState, useCallback } from 'react';
import type { WearableProvider, WearableStats } from '../lib/health';

interface UseHealthProviderResult {
  isAvailable: boolean;
  isAuthorized: boolean;
  isLoading: boolean;
  error: string | null;
  requestAuthorization: () => Promise<boolean>;
  readTodayStats: () => Promise<WearableStats>;
  disconnect: () => Promise<void>;
}

export function useHealthProvider(_provider: WearableProvider): UseHealthProviderResult {
  const [isAuthorized] = useState(false);

  const requestAuthorization = useCallback(async () => {
    return false;
  }, []);

  const readTodayStats = useCallback(async () => {
    return {
      steps: 0,
      activeMinutes: 0,
      caloriesBurned: 0,
      workouts: 0,
      distanceMeters: 0,
    };
  }, []);

  const disconnect = useCallback(async () => {
    // no-op on web
  }, []);

  return {
    isAvailable: false,
    isAuthorized,
    isLoading: false,
    error: null,
    requestAuthorization,
    readTodayStats,
    disconnect,
  };
}
