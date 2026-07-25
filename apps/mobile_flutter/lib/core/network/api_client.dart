import 'package:dio/dio.dart';

import '../storage/token_storage.dart';
import 'api_exception.dart';

/// Dart port of the HTTP contract in `packages/api-client/src/client.ts`:
/// bearer header injection, single-flight 401 refresh-and-retry-once, and
/// JSON/text response negotiation surfaced as [ApiException].
class ApiClient {
  ApiClient({required String baseUrl, required TokenStorage tokenStorage})
    : _tokenStorage = tokenStorage,
      _dio = Dio(
        BaseOptions(
          baseUrl: baseUrl,
          connectTimeout: const Duration(seconds: 10),
          sendTimeout: const Duration(seconds: 10),
          receiveTimeout: const Duration(seconds: 15),
          headers: const {'Content-Type': 'application/json'},
          validateStatus: (_) => true,
        ),
      );

  final Dio _dio;
  final TokenStorage _tokenStorage;
  Future<String?>? _refreshFuture;

  Future<dynamic> get(String path) => _request('GET', path);

  Future<dynamic> post(String path, {Object? body}) =>
      _request('POST', path, body: body);

  Future<dynamic> patch(String path, {Object? body}) =>
      _request('PATCH', path, body: body);

  Future<dynamic> delete(String path, {Object? body}) =>
      _request('DELETE', path, body: body);

  Future<dynamic> _request(
    String method,
    String path, {
    Object? body,
    bool retry = true,
  }) async {
    final accessToken = await _tokenStorage.getAccessToken();

    final response = await _dio.request<dynamic>(
      path,
      data: body,
      options: Options(
        method: method,
        headers: {
          if (accessToken != null) 'Authorization': 'Bearer $accessToken',
        },
      ),
    );

    if (response.statusCode == 401 && retry) {
      final newAccessToken = await _refreshAccessToken();
      if (newAccessToken != null) {
        return _request(method, path, body: body, retry: false);
      }
    }

    if (response.statusCode == null ||
        response.statusCode! < 200 ||
        response.statusCode! >= 300) {
      final data = response.data;
      var message = 'API error: ${response.statusCode}';
      if (data is Map && data['error'] is String) {
        message = data['error'] as String;
      }
      throw ApiException(message, response.statusCode);
    }

    return response.data;
  }

  Future<String?> _refreshAccessToken() {
    return _refreshFuture ??= _doRefresh().whenComplete(() {
      _refreshFuture = null;
    });
  }

  Future<String?> _doRefresh() async {
    final refreshToken = await _tokenStorage.getRefreshToken();
    if (refreshToken == null) return null;

    final response = await _dio.post<dynamic>(
      '/auth/refresh',
      data: {'refreshToken': refreshToken},
    );

    if (response.statusCode == null ||
        response.statusCode! < 200 ||
        response.statusCode! >= 300) {
      await _tokenStorage.clearTokens();
      return null;
    }

    final data = response.data as Map<String, dynamic>;
    final accessToken = data['accessToken'] as String;
    final newRefreshToken = data['refreshToken'] as String;
    await _tokenStorage.saveTokens(accessToken, newRefreshToken);
    return accessToken;
  }
}
