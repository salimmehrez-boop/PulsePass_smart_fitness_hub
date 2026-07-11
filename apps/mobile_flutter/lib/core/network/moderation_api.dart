import 'api_client.dart';

/// Mirrors `packages/api-client/src/moderation.ts` (`reportUser`, `blockUser`,
/// `unblockUser`), used by both the buddy-sessions and messaging screens.
class ModerationApi {
  ModerationApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<void> reportUser(String userId, {required String reason, String? details}) async {
    await _api.post('/users/$userId/report', body: {
      'reason': reason,
      'details': ?details,
    });
  }

  Future<void> blockUser(String userId) async {
    await _api.post('/users/$userId/block');
  }

  Future<void> unblockUser(String userId) async {
    await _api.delete('/users/$userId/block');
  }
}

const reportReasons = {
  'SPAM': 'Spam',
  'HARASSMENT': 'Harcèlement',
  'INAPPROPRIATE_CONTENT': 'Contenu inapproprié',
  'FAKE_PROFILE': 'Faux profil',
  'OTHER': 'Autre',
};
