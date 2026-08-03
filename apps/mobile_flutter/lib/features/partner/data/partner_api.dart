import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/partner.ts`.
class PartnerApi {
  PartnerApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getDashboard() async {
    return await _api.get('/partner/dashboard') as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> getSlots({String? facilityId}) async {
    final data = await _api.get('/partner/slots${facilityId != null ? '?facilityId=$facilityId' : ''}')
        as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createSlot(Map<String, dynamic> input) async {
    return await _api.post('/partner/slots', body: input) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateSlot(
    String slotId,
    Map<String, dynamic> input,
  ) async {
    return await _api.patch('/partner/slots/$slotId', body: input)
        as Map<String, dynamic>;
  }

  Future<void> cancelSlot(String slotId) async {
    await _api.delete('/partner/slots/$slotId');
  }

  Future<List<Map<String, dynamic>>> getCheckIns() async {
    final data = await _api.get('/partner/check-ins') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> getPayouts() async {
    final data = await _api.get('/partner/payouts') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> getAnalytics({int days = 30}) async {
    return await _api.get('/partner/analytics?days=$days') as Map<String, dynamic>;
  }

  Future<String> exportPayoutsCsv() async {
    final data = await _api.get('/partner/payouts/export');
    return data as String;
  }

  Future<List<Map<String, dynamic>>> getFacilities() async {
    final data = await _api.get('/partner/facilities') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> updateFacility(String facilityId, Map<String, dynamic> input) async {
    return await _api.patch('/partner/facilities/$facilityId', body: input) as Map<String, dynamic>;
  }

  /// Shared booking endpoint (not partner-namespaced), called by the staff
  /// scanner. Mirrors `apps/mobile/src/app/partner/check-in.tsx`.
  Future<Map<String, dynamic>> checkIn({required String payload, required String signature}) async {
    return await _api.post('/bookings/check-in', body: {'payload': payload, 'signature': signature})
        as Map<String, dynamic>;
  }
}

const partnerActivityTypes = [
  'YOGA', 'PADEL', 'SWIMMING', 'CROSSFIT', 'RUNNING', 'PILATES', 'MUSCULATION', 'BOXING', 'DANCE',
];

const partnerActivityLabels = {
  'YOGA': 'Yoga', 'PADEL': 'Padel', 'SWIMMING': 'Natation', 'CROSSFIT': 'CrossFit',
  'RUNNING': 'Running', 'PILATES': 'Pilates', 'MUSCULATION': 'Musculation', 'BOXING': 'Boxe', 'DANCE': 'Danse',
};

/// Mirrors `parseScan` in `check-in.tsx`: splits on the LAST `|`, not the first.
({String payload, String signature})? parseScanPayload(String raw) {
  final trimmed = raw.trim();
  final index = trimmed.lastIndexOf('|');
  if (index <= 0) return null;
  return (payload: trimmed.substring(0, index), signature: trimmed.substring(index + 1));
}
