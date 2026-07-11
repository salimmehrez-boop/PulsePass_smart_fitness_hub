import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/wearables.ts` and `strava.ts`.
class WearablesApi {
  WearablesApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getWearables() async {
    final data = await _api.get('/wearables') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> connectWearable(String provider) async {
    return await _api.post('/wearables', body: {'provider': provider, 'connected': true})
        as Map<String, dynamic>;
  }

  Future<void> disconnectWearable(String provider) async {
    await _api.delete('/wearables/$provider');
  }

  Future<void> syncWearableData(List<Map<String, dynamic>> points) async {
    await _api.post('/wearables/sync', body: {'points': points});
  }

  Future<List<Map<String, dynamic>>> getWearableStats({String? date}) async {
    final data = await _api.get('/wearables/stats${date != null ? '?date=$date' : ''}') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> getHealthScore() async {
    return await _api.get('/wearables/health-score') as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getStravaStatus() async {
    return await _api.get('/strava/status') as Map<String, dynamic>;
  }

  Future<String> connectStrava() async {
    final data = await _api.get('/strava/connect') as Map<String, dynamic>;
    return data['authUrl'] as String;
  }

  Future<void> syncStrava() async {
    await _api.post('/strava/sync');
  }

  Future<void> disconnectStrava() async {
    await _api.delete('/strava/disconnect');
  }
}

const wearableProviderLabels = {
  'APPLE_HEALTH': 'Apple Health',
  'GOOGLE_HEALTH_CONNECT': 'Google Health Connect',
  'GARMIN': 'Garmin',
  'FITBIT': 'Fitbit',
};
