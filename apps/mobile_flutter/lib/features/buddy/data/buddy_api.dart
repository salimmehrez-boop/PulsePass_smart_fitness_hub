import '../../../core/network/api_client.dart';

/// Mirrors the backend truth in `apps/api/src/routes/buddyConnection.ts` and
/// `apps/mobile/src/app/buddy-connections/*.tsx` — NOT the stale
/// `packages/api-client/src/buddy-connections.ts` contract (different shapes,
/// see Phase 4 research notes: real response key is `buddies`, not
/// `connections`; single `PATCH {accept}` not `/accept`+`/decline` sub-routes;
/// send-request body key is `addresseeId` not `userId`).
class BuddyApi {
  BuddyApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getBuddies() async {
    final data = await _api.get('/buddy-connections') as Map<String, dynamic>;
    return (data['buddies'] as List).cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> getRequests() async {
    final data = await _api.get('/buddy-connections/requests') as Map<String, dynamic>;
    return (data['requests'] as List).cast<Map<String, dynamic>>();
  }

  Future<void> respond(String connectionId, {required bool accept}) async {
    await _api.patch('/buddy-connections/$connectionId', body: {'accept': accept});
  }

  Future<void> remove(String connectionId) async {
    await _api.delete('/buddy-connections/$connectionId');
  }

  Future<List<Map<String, dynamic>>> searchUsers(String query) async {
    final data = await _api.get('/users/search?q=${Uri.encodeComponent(query)}&limit=20')
        as Map<String, dynamic>;
    return (data['users'] as List).cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> sendRequest(String addresseeId) async {
    return await _api.post('/buddy-connections', body: {'addresseeId': addresseeId})
        as Map<String, dynamic>;
  }
}
