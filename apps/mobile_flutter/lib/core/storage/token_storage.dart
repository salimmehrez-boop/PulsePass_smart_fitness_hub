import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Keychain/Keystore-backed token storage, mirroring
/// `apps/mobile/src/lib/secureStorage.ts` (same logical key names) and the
/// `TokenStorage` interface from `packages/api-client/src/storage.ts`.
class TokenStorage {
  TokenStorage({FlutterSecureStorage? storage})
      : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  static const _accessTokenKey = 'pulsepass_access_token';
  static const _refreshTokenKey = 'pulsepass_refresh_token';

  Future<String?> getAccessToken() => _storage.read(key: _accessTokenKey);

  Future<String?> getRefreshToken() => _storage.read(key: _refreshTokenKey);

  Future<void> saveTokens(String accessToken, String refreshToken) async {
    await _storage.write(key: _accessTokenKey, value: accessToken);
    await _storage.write(key: _refreshTokenKey, value: refreshToken);
  }

  Future<void> clearTokens() async {
    await _storage.delete(key: _accessTokenKey);
    await _storage.delete(key: _refreshTokenKey);
  }
}
