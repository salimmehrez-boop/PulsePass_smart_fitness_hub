import '../../../core/network/api_client.dart';
import '../domain/fitness_profile.dart';

/// Mirrors `getFitnessProfile` / `updateFitnessProfile` in
/// `packages/api-client/src/profile.ts`.
class FitnessProfileApi {
  FitnessProfileApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getFitnessProfile() async {
    return await _api.get('/fitness-profile') as Map<String, dynamic>;
  }

  Future<void> updateFitnessProfile({
    List<FitnessGoal>? goals,
    List<ActivityType>? activities,
    FitnessLevel? level,
    Frequency? frequency,
  }) async {
    await _api.patch('/fitness-profile', body: {
      if (goals != null) 'goals': goals.map((g) => g.wire).toList(),
      if (activities != null) 'activities': activities.map((a) => a.wire).toList(),
      if (level != null) 'level': level.wire,
      if (frequency != null) 'frequency': frequency.wire,
    });
  }
}
