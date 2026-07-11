import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/messages.ts` (accurate contract, unlike
/// the stale buddy-connections one). Note `/messages/conversations/:otherUserId`
/// (GET) marks the conversation read as a server-side side effect — no
/// separate mark-read call from the client.
class MessagingApi {
  MessagingApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getConversations() async {
    final data = await _api.get('/messages/conversations') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> getConversation(String otherUserId) async {
    final data = await _api.get('/messages/conversations/$otherUserId') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> sendMessage(String otherUserId, String content) async {
    return await _api.post('/messages', body: {
      'receiverId': otherUserId,
      'content': content,
    }) as Map<String, dynamic>;
  }
}
