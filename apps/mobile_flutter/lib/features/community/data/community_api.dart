import '../../../core/network/api_client.dart';

/// Mirrors `getBuddySessions` in `packages/api-client/src/buddy.ts`.
class CommunityApi {
  CommunityApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getBuddySessions() async {
    final data = await _api.get('/buddy-sessions') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }
}
