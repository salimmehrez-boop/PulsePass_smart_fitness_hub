/// Mirrors `ApiError` from `packages/api-client/src/errors.ts`.
class ApiException implements Exception {
  ApiException(this.message, [this.status]);

  final String message;
  final int? status;

  @override
  String toString() => 'ApiException($status): $message';
}
