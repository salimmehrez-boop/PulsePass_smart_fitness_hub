import { useState, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import type { HealthKitPermissions, HealthObserver, HealthPermission } from 'react-native-health';
import type { Permission } from 'react-native-health-connect';
import {
  connectWearable,
  disconnectWearable,
  type WearableProvider,
  type WearableStats,
} from '../lib/health';

const APPLE_HEALTH_PERMISSIONS: HealthKitPermissions = {
  permissions: {
    read: [
      'StepCount',
      'ActiveEnergyBurned',
      'DistanceWalkingRunning',
      'Workout',
      'AppleExerciseTime',
    ] as unknown as HealthPermission[],
    write: [] as HealthPermission[],
  },
};

const GOOGLE_HEALTH_PERMISSIONS: Permission[] = [
  { accessType: 'read', recordType: 'Steps' },
  { accessType: 'read', recordType: 'Distance' },
  { accessType: 'read', recordType: 'TotalCaloriesBurned' },
  { accessType: 'read', recordType: 'ExerciseSession' },
  { accessType: 'read', recordType: 'ActiveCaloriesBurned' },
];

interface UseHealthProviderResult {
  isAvailable: boolean;
  isAuthorized: boolean;
  isLoading: boolean;
  error: string | null;
  requestAuthorization: () => Promise<boolean>;
  readTodayStats: () => Promise<WearableStats>;
  disconnect: () => Promise<void>;
}

function getTodayBounds() {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return { start, end: now };
}

export function useHealthProvider(provider: WearableProvider): UseHealthProviderResult {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const isAppleHealth = provider === 'APPLE_HEALTH' && Platform.OS === 'ios';
  const isGoogleHealthConnect = provider === 'GOOGLE_HEALTH_CONNECT' && Platform.OS === 'android';
  const isNativeHealth = isAppleHealth || isGoogleHealthConnect;

  useEffect(() => {
    if (!isNativeHealth) {
      setIsLoading(false);
      return;
    }

    async function checkAvailability() {
      try {
        if (isAppleHealth) {
          const { default: AppleHealthKit } = await import('react-native-health');
          AppleHealthKit.isAvailable((_, available) => {
            setIsAvailable(available);
            setIsLoading(false);
          });
        } else if (isGoogleHealthConnect) {
          const HealthConnect = await import('react-native-health-connect');
          const status = await HealthConnect.getSdkStatus();
          setIsAvailable(status === HealthConnect.SdkAvailabilityStatus.SDK_AVAILABLE);
          setIsLoading(false);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Health provider unavailable');
        setIsLoading(false);
      }
    }

    void checkAvailability();
  }, [isNativeHealth, isAppleHealth, isGoogleHealthConnect]);

  const requestAuthorization = useCallback(async (): Promise<boolean> => {
    if (!isNativeHealth) return false;

    setIsLoading(true);
    setError(null);

    try {
      if (isAppleHealth) {
        const { default: AppleHealthKit } = await import('react-native-health');
        const authorized = await new Promise<boolean>((resolve, reject) => {
          AppleHealthKit.initHealthKit(APPLE_HEALTH_PERMISSIONS, (err: string) => {
            if (err) {
              reject(new Error(err));
            } else {
              resolve(true);
            }
          });
        });

        await connectWearable({
          provider: 'APPLE_HEALTH',
          connected: authorized,
          scopes: APPLE_HEALTH_PERMISSIONS.permissions.read,
        });

        setIsAuthorized(authorized);
        setIsLoading(false);
        return authorized;
      }

      if (isGoogleHealthConnect) {
        const HealthConnect = await import('react-native-health-connect');
        await HealthConnect.initialize();
        const granted = await HealthConnect.requestPermission(GOOGLE_HEALTH_PERMISSIONS);
        const authorized = granted.length > 0;

        await connectWearable({
          provider: 'GOOGLE_HEALTH_CONNECT',
          connected: authorized,
          scopes: GOOGLE_HEALTH_PERMISSIONS.map(p => p.recordType),
        });

        setIsAuthorized(authorized);
        setIsLoading(false);
        return authorized;
      }

      return false;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authorization failed';
      setError(message);
      setIsLoading(false);
      return false;
    }
  }, [isNativeHealth, isAppleHealth, isGoogleHealthConnect]);

  const readTodayStats = useCallback(async (): Promise<WearableStats> => {
    if (!isNativeHealth || !isAuthorized) {
      return { steps: 0, activeMinutes: 0, caloriesBurned: 0, workouts: 0, distanceMeters: 0 };
    }

    const empty = {
      steps: 0,
      activeMinutes: 0,
      caloriesBurned: 0,
      workouts: 0,
      distanceMeters: 0,
    };

    const { start, end } = getTodayBounds();

    try {
      if (isAppleHealth) {
        const { default: AppleHealthKit } = await import('react-native-health');

        const [stepsResult, energyResult, distanceResult, workoutResult] = await Promise.all([
          new Promise<{ value: number }>((resolve, reject) => {
            AppleHealthKit.getStepCount({ date: end.toISOString() }, (err: string, results) => {
              if (err) reject(new Error(err));
              else resolve(results);
            });
          }).catch(() => ({ value: 0 })),
          new Promise<Array<{ value: number }>>((resolve, reject) => {
            AppleHealthKit.getActiveEnergyBurned(
              { startDate: start.toISOString(), endDate: end.toISOString() },
              (err: string, results) => {
                if (err) reject(new Error(err));
                else resolve(results);
              }
            );
          }).catch(() => []),
          new Promise<{ value: number }>((resolve, reject) => {
            AppleHealthKit.getDistanceWalkingRunning(
              { date: end.toISOString() },
              (err: string, results) => {
                if (err) reject(new Error(err));
                else resolve(results);
              }
            );
          }).catch(() => ({ value: 0 })),
          new Promise<Array<unknown>>((resolve, reject) => {
            AppleHealthKit.getSamples(
              {
                type: 'Workout' as HealthObserver,
                startDate: start.toISOString(),
                endDate: end.toISOString(),
              },
              (err: string, results) => {
                if (err) reject(new Error(err));
                else resolve(results);
              }
            );
          }).catch(() => []),
        ]);

        const calories = energyResult.reduce((sum, sample) => sum + (sample.value ?? 0), 0);

        return {
          steps: stepsResult.value ?? 0,
          activeMinutes: 0,
          caloriesBurned: Math.round(calories),
          workouts: workoutResult.length,
          distanceMeters: distanceResult.value ?? 0,
        };
      }

      if (isGoogleHealthConnect) {
        const HealthConnect = await import('react-native-health-connect');

        const [stepsAgg, distanceAgg, caloriesAgg, sessions] = await Promise.all([
          HealthConnect.aggregateRecord({
            recordType: 'Steps',
            timeRangeFilter: {
              operator: 'between',
              startTime: start.toISOString(),
              endTime: end.toISOString(),
            },
          }).catch(() => ({ COUNT_TOTAL: 0 })),
          HealthConnect.aggregateRecord({
            recordType: 'Distance',
            timeRangeFilter: {
              operator: 'between',
              startTime: start.toISOString(),
              endTime: end.toISOString(),
            },
          }).catch(() => ({ DISTANCE: 0 })),
          HealthConnect.aggregateRecord({
            recordType: 'TotalCaloriesBurned',
            timeRangeFilter: {
              operator: 'between',
              startTime: start.toISOString(),
              endTime: end.toISOString(),
            },
          }).catch(() => ({ ENERGY_TOTAL: 0 })),
          HealthConnect.readRecords('ExerciseSession', {
            timeRangeFilter: {
              operator: 'between',
              startTime: start.toISOString(),
              endTime: end.toISOString(),
            },
          }).catch(() => ({ records: [] })),
        ]);

        return {
          steps: (stepsAgg as { COUNT_TOTAL?: number }).COUNT_TOTAL ?? 0,
          activeMinutes: 0,
          caloriesBurned: Math.round(
            (caloriesAgg as { ENERGY_TOTAL?: { kilocalories?: number } }).ENERGY_TOTAL
              ?.kilocalories ?? 0
          ),
          workouts: sessions.records?.length ?? 0,
          distanceMeters:
            (distanceAgg as { DISTANCE?: { inMeters?: number } }).DISTANCE?.inMeters ?? 0,
        };
      }

      return empty;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read health data');
      return empty;
    }
  }, [isNativeHealth, isAppleHealth, isGoogleHealthConnect, isAuthorized]);

  const disconnect = useCallback(async () => {
    if (!isNativeHealth) return;
    await disconnectWearable(provider);
    setIsAuthorized(false);
  }, [isNativeHealth, provider]);

  return {
    isAvailable,
    isAuthorized,
    isLoading,
    error,
    requestAuthorization,
    readTodayStats,
    disconnect,
  };
}
