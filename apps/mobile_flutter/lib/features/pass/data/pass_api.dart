import '../../../core/network/api_client.dart';

/// Mirrors `getMyRegistrations` in `packages/api-client/src/events.ts`.
class PassApi {
  PassApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getMyRegistrations() async {
    final data = await _api.get('/events/me/registrations') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }
}
