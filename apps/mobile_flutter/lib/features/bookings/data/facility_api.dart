import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/facilities.ts`.
class FacilityApi {
  FacilityApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getFacility(String id) async {
    return await _api.get('/facilities/$id') as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> getFacilitySlots(String id) async {
    final from = Uri.encodeQueryComponent(
      DateTime.now().toUtc().toIso8601String(),
    );
    final data =
        await _api.get('/facilities/$id/slots?status=OPEN&dateFrom=$from')
            as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> getSlot(String facilityId, String slotId) async {
    return await _api.get('/facilities/$facilityId/slots/$slotId')
        as Map<String, dynamic>;
  }
}
