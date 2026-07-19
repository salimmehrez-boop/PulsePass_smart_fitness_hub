import '../../../core/network/api_client.dart';

class CompanyApi {
  CompanyApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getDashboard(String organizationId) async {
    return await _api.get('/organizations/$organizationId/dashboard')
        as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> getMembers(String organizationId) async {
    final data =
        await _api.get('/organizations/$organizationId/members')
            as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createInvitation(
    String organizationId,
    String email,
  ) async {
    return await _api.post(
          '/organizations/$organizationId/invitations',
          body: {'email': email, 'role': 'EMPLOYEE'},
        )
        as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> fundEmployee(
    String organizationId,
    String memberId,
    int amount,
  ) async {
    return await _api.post(
          '/organizations/$organizationId/members/$memberId/wallet',
          body: {'amount': amount},
        )
        as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> updateMember(
    String organizationId,
    String memberId,
    String status,
  ) async {
    return await _api.patch(
          '/organizations/$organizationId/members/$memberId',
          body: {'status': status},
        )
        as Map<String, dynamic>;
  }
}
