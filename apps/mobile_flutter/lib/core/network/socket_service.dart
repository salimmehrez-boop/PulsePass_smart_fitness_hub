import 'package:socket_io_client/socket_io_client.dart' as io;

import '../storage/token_storage.dart';

/// Dart port of `apps/mobile/src/lib/socket.ts`. Same config: `path: /ws`,
/// `transports: [websocket]`, `auth: {token}`, 5 reconnection attempts,
/// 2s delay. The server auto-joins each authenticated socket to a room
/// named after the user's own id, so no explicit room-join call is needed
/// here — only `message:new` is currently wired.
class SocketService {
  SocketService({required TokenStorage tokenStorage, required String baseUrl})
      : _tokenStorage = tokenStorage,
        _baseUrl = baseUrl;

  final TokenStorage _tokenStorage;
  final String _baseUrl;
  io.Socket? _socket;

  Future<io.Socket> connect() async {
    if (_socket != null && _socket!.connected) return _socket!;
    _socket?.dispose();

    final accessToken = await _tokenStorage.getAccessToken();
    _socket = io.io(
      _baseUrl,
      io.OptionBuilder()
          .setPath('/ws')
          .setTransports(['websocket'])
          .setAuth({'token': accessToken})
          .setReconnectionAttempts(5)
          .setReconnectionDelay(2000)
          .build(),
    );
    return _socket!;
  }

  /// Subscribes to `message:new`; returns an unsubscribe function.
  void Function() onNewMessage(void Function(Map<String, dynamic> message) handler) {
    void listener(dynamic data) => handler(Map<String, dynamic>.from(data as Map));
    _socket?.on('message:new', listener);
    return () => _socket?.off('message:new', listener);
  }

  void disconnect() {
    _socket?.disconnect();
    _socket?.dispose();
    _socket = null;
  }
}
