import '../../../core/network/api_client.dart';
import '../../../core/storage/token_storage.dart';
import '../domain/auth_user.dart';

/// Mirrors `packages/api-client/src/auth.ts`.
class AuthApi {
  AuthApi({required ApiClient apiClient, required TokenStorage tokenStorage})
    : _api = apiClient,
      _tokenStorage = tokenStorage;

  final ApiClient _api;
  final TokenStorage _tokenStorage;

  Future<void> register({
    required String email,
    required String password,
    String? firstName,
    String? lastName,
    String? invitationToken,
  }) async {
    final data =
        await _api.post(
              '/auth/register',
              body: {
                'email': email,
                'password': password,
                'firstName': ?firstName,
                'lastName': ?lastName,
                'invitationToken': ?invitationToken,
              },
            )
            as Map<String, dynamic>;
    await _tokenStorage.saveTokens(
      data['accessToken'] as String,
      data['refreshToken'] as String,
    );
  }

  Future<void> login({required String email, required String password}) async {
    final data =
        await _api.post(
              '/auth/login',
              body: {'email': email, 'password': password},
            )
            as Map<String, dynamic>;
    await _tokenStorage.saveTokens(
      data['accessToken'] as String,
      data['refreshToken'] as String,
    );
  }

  /// Google/Apple ID-token OAuth, mirrors `SocialLoginButtons.tsx` -> `/auth/oauth`.
  Future<void> oauth({
    required String idToken,
    required String provider,
  }) async {
    final data =
        await _api.post(
              '/auth/oauth',
              body: {'idToken': idToken, 'provider': provider},
            )
            as Map<String, dynamic>;
    await _tokenStorage.saveTokens(
      data['accessToken'] as String,
      data['refreshToken'] as String,
    );
  }

  Future<void> logout() async {
    final refreshToken = await _tokenStorage.getRefreshToken();
    if (refreshToken != null) {
      try {
        await _api.post('/auth/logout', body: {'refreshToken': refreshToken});
      } catch (_) {
        // Best-effort server-side revocation, mirrors the `.catch(() => {})` in auth.ts.
      }
    }
    await _tokenStorage.clearTokens();
  }

  Future<AuthUser> fetchCurrentUser() async {
    final data = await _api.get('/users/me') as Map<String, dynamic>;
    return AuthUser.fromJson(data);
  }

  /// Mirrors `updateUser` in `packages/api-client/src/profile.ts`.
  Future<AuthUser> updateUser({
    String? firstName,
    String? lastName,
    String? phone,
    String? preferredLanguage,
  }) async {
    final data =
        await _api.patch(
              '/users/me',
              body: {
                'firstName': ?firstName,
                'lastName': ?lastName,
                'phone': ?phone,
                'preferredLanguage': ?preferredLanguage,
              },
            )
            as Map<String, dynamic>;
    return AuthUser.fromJson(data);
  }

  Future<Map<String, dynamic>> resendVerificationEmail() async {
    return await _api.post('/auth/resend-verification') as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> verifyEmailToken(String token) async {
    return await _api.get(
          '/auth/verify-email?token=${Uri.encodeComponent(token)}',
        )
        as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> forgotPassword(String email) async {
    return await _api.post('/auth/forgot-password', body: {'email': email})
        as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> resetPassword({
    required String token,
    required String password,
  }) async {
    return await _api.post(
          '/auth/reset-password',
          body: {'token': token, 'password': password},
        )
        as Map<String, dynamic>;
  }
}
