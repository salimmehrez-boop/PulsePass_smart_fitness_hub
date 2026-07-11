import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../config/app_config.dart';
import '../network/api_client.dart';
import '../network/geofencing_service.dart';
import '../network/moderation_api.dart';
import '../network/nfc_service.dart';
import '../network/notifications_service.dart';
import '../network/socket_service.dart';
import '../storage/token_storage.dart';

part 'core_providers.g.dart';

@Riverpod(keepAlive: true)
TokenStorage tokenStorage(Ref ref) => TokenStorage();

@Riverpod(keepAlive: true)
ApiClient apiClient(Ref ref) {
  return ApiClient(
    baseUrl: AppConfig.apiUrl,
    tokenStorage: ref.watch(tokenStorageProvider),
  );
}

@Riverpod(keepAlive: true)
ModerationApi moderationApi(Ref ref) => ModerationApi(apiClient: ref.watch(apiClientProvider));

@Riverpod(keepAlive: true)
SocketService socketService(Ref ref) {
  final service = SocketService(
    tokenStorage: ref.watch(tokenStorageProvider),
    baseUrl: AppConfig.apiUrl,
  );
  ref.onDispose(service.disconnect);
  return service;
}

@Riverpod(keepAlive: true)
NfcService nfcService(Ref ref) => NfcService();

@Riverpod(keepAlive: true)
NotificationsService notificationsService(Ref ref) => NotificationsService();

@Riverpod(keepAlive: true)
GeofencingService geofencingService(Ref ref) {
  final service = GeofencingService();
  ref.onDispose(service.stopWatching);
  return service;
}
