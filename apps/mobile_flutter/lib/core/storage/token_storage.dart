import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Keychain/Keystore-backed token storage, mirroring
/// `apps/mobile/src/lib/secureStorage.ts` (same logical key names) and the
/// `TokenStorage` interface from `packages/api-client/src/storage.ts`.
class TokenStorage {
  TokenStorage({FlutterSecureStorage? storage})
    : _storage = storage ?? const FlutterSecureStorage();

  final FlutterSecureStorage _storage;

  static const _storageTimeout = Duration(seconds: 2);

  String? _memoryAccessToken;
  String? _memoryRefreshToken;

  static const _accessTokenKey = 'pulsepass_access_token';
  static const _refreshTokenKey = 'pulsepass_refresh_token';

  Future<String?> getAccessToken() async {
    try {
      final value = await _storage
          .read(key: _accessTokenKey)
          .timeout(_storageTimeout);
      return value ?? _memoryAccessToken;
    } catch (_) {
      return _memoryAccessToken;
    }
  }

  Future<String?> getRefreshToken() async {
    try {
      final value = await _storage
          .read(key: _refreshTokenKey)
          .timeout(_storageTimeout);
      return value ?? _memoryRefreshToken;
    } catch (_) {
      return _memoryRefreshToken;
    }
  }

  Future<void> saveTokens(String accessToken, String refreshToken) async {
    _memoryAccessToken = accessToken;
    _memoryRefreshToken = refreshToken;
    try {
      await Future.wait([
        _storage.write(key: _accessTokenKey, value: accessToken),
        _storage.write(key: _refreshTokenKey, value: refreshToken),
      ]).timeout(_storageTimeout);
    } catch (_) {
      // Keep the authenticated session in memory when Keychain is unavailable.
    }
  }

  Future<void> clearTokens() async {
    _memoryAccessToken = null;
    _memoryRefreshToken = null;
    try {
      await Future.wait([
        _storage.delete(key: _accessTokenKey),
        _storage.delete(key: _refreshTokenKey),
      ]).timeout(_storageTimeout);
    } catch (_) {
      // The in-memory session is already cleared.
    }
  }
}
