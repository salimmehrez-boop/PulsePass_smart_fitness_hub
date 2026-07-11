import '../../../core/network/api_client.dart';

/// Mirrors the calls in `apps/mobile/src/app/(tabs)/activities.tsx`
/// (`/activities/mine`) and `packages/api-client/src/tournaments.ts`.
class ActivitiesApi {
  ActivitiesApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getMyActivities() async {
    final data = await _api.get('/activities/mine');
    final list = data is Map<String, dynamic> ? data['activities'] as List<dynamic> : data as List<dynamic>;
    return list.cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> getTournaments() async {
    final data = await _api.get('/tournaments');
    final list = data is Map<String, dynamic> ? data['items'] as List<dynamic> : data as List<dynamic>;
    return list.cast<Map<String, dynamic>>();
  }
}
