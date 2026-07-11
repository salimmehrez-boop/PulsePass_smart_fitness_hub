import '../../../core/network/api_client.dart';

/// Mirrors the `/activities/*` calls in `apps/mobile/src/app/activities/*.tsx`
/// (`apps/api/src/routes/casualActivity.ts`).
class ActivityDetailApi {
  ActivityDetailApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getActivity(String id) async {
    return await _api.get('/activities/$id') as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> createActivity(Map<String, dynamic> body) async {
    return await _api.post('/activities', body: body) as Map<String, dynamic>;
  }

  Future<void> respond(String id, {required bool accept}) async {
    await _api.post('/activities/$id/respond', body: {'accept': accept});
  }

  Future<void> join(String id) async {
    await _api.post('/activities/$id/join');
  }

  Future<void> cancel(String id, {String? reason}) async {
    await _api.delete('/activities/$id', body: reason != null ? {'reason': reason} : null);
  }

  Future<void> approveParticipant(String activityId, String participantId) async {
    await _api.patch('/activities/$activityId/participants/$participantId', body: {
      'action': 'approve',
    });
  }

  Future<void> removeParticipant(String activityId, String participantId, String userId) async {
    await _api.patch('/activities/$activityId/participants/$participantId', body: {
      'action': 'remove',
      'userId': userId,
    });
  }
}
