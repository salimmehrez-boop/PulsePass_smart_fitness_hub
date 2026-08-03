import '../../../core/network/api_client.dart';

/// Mirrors `getFacilities` in `packages/api-client/src/facilities.ts`. The
/// `FacilityFilters` contract has no free-text `search` param — filtering by
/// name is done client-side in the screen, same as the other query-only filters
/// (activity/distance/rating/credits) that the full Explore screen will add later.
class ExploreApi {
  ExploreApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getFacilities({
    int limit = 20,
    int offset = 0,
  }) async {
    final data =
        await _api.get('/facilities?limit=$limit&offset=$offset')
            as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }
}
