import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/events.ts` plus the additional
/// `/events/{id}/my-pass` and `/events/{id}/wall/leaderboard` endpoints
/// found directly in the RN screens (not in the typed api-client package).
class EventsApi {
  EventsApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getEvent(String id) async {
    return await _api.get('/events/$id') as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> registerForEvent(String eventId, Map<String, String> formAnswers) async {
    return await _api.post('/events/$eventId/register', body: {'formAnswers': formAnswers})
        as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getMyPass(String eventId) async {
    return await _api.get('/events/$eventId/my-pass') as Map<String, dynamic>;
  }

  // Wall
  Future<Map<String, dynamic>> getWallPosts(
    String eventId, {
    String? cursor,
    String sortBy = 'recent',
    bool organizerOnly = false,
  }) async {
    final params = <String, String>{
      'sortBy': sortBy,
      'cursor': ?cursor,
      if (organizerOnly) 'organizerOnly': 'true',
    };
    final query = Uri(queryParameters: params).query;
    return await _api.get('/events/$eventId/wall?$query') as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> getWallLeaderboard(String eventId) async {
    final data = await _api.get('/events/$eventId/wall/leaderboard') as Map<String, dynamic>;
    return (data['leaderboard'] as List).cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createWallPost(String eventId, String content) async {
    return await _api.post('/events/$eventId/wall', body: {'content': content}) as Map<String, dynamic>;
  }

  Future<void> likeWallPost(String eventId, String postId) async {
    await _api.post('/events/$eventId/wall/$postId/like');
  }

  Future<void> deleteWallPost(String eventId, String postId) async {
    await _api.delete('/events/$eventId/wall/$postId');
  }

  Future<Map<String, dynamic>> createWallReply(String eventId, String postId, String content) async {
    return await _api.post('/events/$eventId/wall/$postId/replies', body: {'content': content})
        as Map<String, dynamic>;
  }

  // Carpool
  Future<List<Map<String, dynamic>>> getCarpoolOffers(String eventId) async {
    final data = await _api.get('/events/$eventId/carpool') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createCarpoolOffer(String eventId, Map<String, dynamic> body) async {
    return await _api.post('/events/$eventId/carpool', body: body) as Map<String, dynamic>;
  }

  Future<void> deleteCarpoolOffer(String eventId, String offerId) async {
    await _api.delete('/events/$eventId/carpool/$offerId');
  }

  Future<void> contactDriver(String eventId, String offerId) async {
    await _api.post('/events/$eventId/carpool/$offerId/contact', body: {
      'message': 'Bonjour, je suis intéressé par votre offre de covoiturage.',
    });
  }

  // Training pack
  Future<Map<String, dynamic>> getTrainingPack(String eventId) async {
    return await _api.get('/events/$eventId/training-pack') as Map<String, dynamic>;
  }

  Future<void> subscribeTrainingPack(String eventId) async {
    await _api.post('/events/$eventId/training-pack/subscribe');
  }

  Future<void> completeTrainingSession(String eventId, String sessionId) async {
    await _api.post('/events/$eventId/training-pack/sessions/$sessionId/complete');
  }
}
