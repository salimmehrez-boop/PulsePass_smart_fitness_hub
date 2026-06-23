import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { getWearableConnections, syncWearableData, type WearableDataPointInput, type WearableStats } from './health';
import { getAccessToken } from './secureStorage';

export const HEALTH_SYNC_TASK = 'PULSEPASS_HEALTH_SYNC';

function buildDataPoints(
  provider: 'APPLE_HEALTH' | 'GOOGLE_HEALTH_CONNECT',
  date: string,
  stats: WearableStats
): WearableDataPointInput[] {
  return ([
    { provider, date, metric: 'STEPS' as const, value: stats.steps },
    { provider, date, metric: 'ACTIVE_MINUTES' as const, value: stats.activeMinutes },
    { provider, date, metric: 'CALORIES_BURNED' as const, value: stats.caloriesBurned },
    { provider, date, metric: 'WORKOUTS' as const, value: stats.workouts },
    { provider, date, metric: 'DISTANCE_METERS' as const, value: stats.distanceMeters },
  ] as WearableDataPointInput[]).filter(p => p.value > 0);
}

// The task is defined at module level so it is registered before any component mounts.
TaskManager.defineTask(HEALTH_SYNC_TASK, async () => {
  try {
    const token = await getAccessToken();
    if (!token) return BackgroundFetch.BackgroundFetchResult.NoData;

    const connections = await getWearableConnections();
    const date = new Date().toISOString().split('T')[0];
    const allPoints: WearableDataPointInput[] = [];

    for (const connection of connections) {
      if (!connection.connected) continue;

      if (connection.provider === 'APPLE_HEALTH' && Platform.OS === 'ios') {
        const { default: AppleHealthKit } = await import('react-native-health');
        const stats = await new Promise<WearableStats>((resolve, reject) => {
          const opts = { date: new Date().toISOString(), includeManuallyAdded: false };
          AppleHealthKit.getStepCount(opts, (err, result) => {
            if (err) { reject(new Error(err)); return; }
            AppleHealthKit.getActiveEnergyBurned({ startDate: new Date(new Date().setHours(0,0,0,0)).toISOString(), endDate: new Date().toISOString() }, (_e, calories) => {
              resolve({
                steps: result?.value ?? 0,
                activeMinutes: 0,
                caloriesBurned: Array.isArray(calories) ? calories.reduce((s: number, c: { value: number }) => s + c.value, 0) : 0,
                workouts: 0,
                distanceMeters: 0,
              });
            });
          });
        });
        allPoints.push(...buildDataPoints('APPLE_HEALTH', date, stats));
      }

      if (connection.provider === 'GOOGLE_HEALTH_CONNECT' && Platform.OS === 'android') {
        const HealthConnect = await import('react-native-health-connect');
        const startTime = new Date(new Date().setHours(0, 0, 0, 0)).toISOString();
        const endTime = new Date().toISOString();
        const [stepsResult, caloriesResult] = await Promise.allSettled([
          HealthConnect.readRecords('Steps', { timeRangeFilter: { operator: 'between', startTime, endTime } }),
          HealthConnect.readRecords('TotalCaloriesBurned', { timeRangeFilter: { operator: 'between', startTime, endTime } }),
        ]);
        const steps = stepsResult.status === 'fulfilled'
          ? stepsResult.value.records.reduce((s: number, r: { count: number }) => s + r.count, 0)
          : 0;
        const calories = caloriesResult.status === 'fulfilled'
          ? caloriesResult.value.records.reduce((s: number, r: { energy: { inKilocalories: number } }) => s + r.energy.inKilocalories, 0)
          : 0;
        allPoints.push(...buildDataPoints('GOOGLE_HEALTH_CONNECT', date, {
          steps,
          activeMinutes: 0,
          caloriesBurned: Math.round(calories),
          workouts: 0,
          distanceMeters: 0,
        }));
      }
    }

    if (allPoints.length === 0) return BackgroundFetch.BackgroundFetchResult.NoData;

    await syncWearableData(allPoints);
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundHealthSync(): Promise<void> {
  try {
    const status = await BackgroundFetch.getStatusAsync();
    if (
      status === BackgroundFetch.BackgroundFetchStatus.Restricted ||
      status === BackgroundFetch.BackgroundFetchStatus.Denied
    ) {
      return;
    }

    const isRegistered = await TaskManager.isTaskRegisteredAsync(HEALTH_SYNC_TASK);
    if (isRegistered) return;

    await BackgroundFetch.registerTaskAsync(HEALTH_SYNC_TASK, {
      minimumInterval: 15 * 60, // 15 minutes minimum (OS may fire less often)
      stopOnTerminate: false,   // keep running after app close on Android
      startOnBoot: true,        // restart on device reboot on Android
    });
  } catch {
    // BackgroundFetch not available in Expo Go — silently ignore
  }
}

export async function unregisterBackgroundHealthSync(): Promise<void> {
  try {
    const isRegistered = await TaskManager.isTaskRegisteredAsync(HEALTH_SYNC_TASK);
    if (isRegistered) {
      await BackgroundFetch.unregisterTaskAsync(HEALTH_SYNC_TASK);
    }
  } catch {
    // ignore
  }
}
