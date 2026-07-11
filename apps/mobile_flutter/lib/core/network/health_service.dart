import 'package:health/health.dart';

/// Dart port of `apps/mobile/src/hooks/useHealthProvider.ts`. Unlike the RN
/// app (separate `react-native-health` / `react-native-health-connect`
/// packages branched by `Platform.OS`), the `health` package unifies
/// HealthKit (iOS) and Health Connect (Android) behind one API — read-only,
/// matching the RN app's permission scope (steps, active energy, distance,
/// workouts).
class HealthService {
  final _health = Health();
  static const _types = [
    HealthDataType.STEPS,
    HealthDataType.ACTIVE_ENERGY_BURNED,
    HealthDataType.DISTANCE_WALKING_RUNNING,
    HealthDataType.WORKOUT,
  ];

  Future<bool> requestPermissions() async {
    await _health.configure();
    final granted = await _health.hasPermissions(_types) ?? false;
    if (granted) return true;
    return _health.requestAuthorization(_types);
  }

  Future<num> getStepCount(DateTime start, DateTime end) async {
    final total = await _health.getTotalStepsInInterval(start, end);
    return total ?? 0;
  }

  Future<double> getActiveEnergyBurned(DateTime start, DateTime end) async {
    final points = await _health.getHealthDataFromTypes(
      types: const [HealthDataType.ACTIVE_ENERGY_BURNED],
      startTime: start,
      endTime: end,
    );
    return points.fold<double>(0, (sum, p) => sum + ((p.value as NumericHealthValue).numericValue));
  }

  Future<double> getDistanceMeters(DateTime start, DateTime end) async {
    final points = await _health.getHealthDataFromTypes(
      types: const [HealthDataType.DISTANCE_WALKING_RUNNING],
      startTime: start,
      endTime: end,
    );
    return points.fold<double>(0, (sum, p) => sum + ((p.value as NumericHealthValue).numericValue));
  }

  Future<List<HealthDataPoint>> getWorkouts(DateTime start, DateTime end) async {
    return _health.getHealthDataFromTypes(
      types: const [HealthDataType.WORKOUT],
      startTime: start,
      endTime: end,
    );
  }
}
