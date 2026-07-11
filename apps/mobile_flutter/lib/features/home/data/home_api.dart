import '../../../core/network/api_client.dart';

/// Mirrors the calls made by `apps/mobile/src/app/(tabs)/index.tsx`:
/// `getWallet`, `getBookings`, `getBadges` (via `packages/api-client`).
///
/// Uses raw `Map<String, dynamic>` DTOs rather than typed models — these tab
/// list screens only read a handful of fields each, and the richer typed
/// models are worth building once the detail screens (Phase 4-6) need them.
class HomeApi {
  HomeApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getWallet() async {
    return await _api.get('/wallet') as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> getBookings() async {
    final data = await _api.get('/bookings') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> getBadges() async {
    final data = await _api.get('/badges') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }
}
