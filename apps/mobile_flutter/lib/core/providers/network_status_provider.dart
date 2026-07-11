import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

part 'network_status_provider.g.dart';

/// Port of `apps/mobile/src/hooks/useNetworkStatus.ts`. `connectivity_plus`
/// only reports interface-level connectivity (no real reachability probe
/// like RN's NetInfo `isInternetReachable`) — `ConnectivityResult.none`
/// is treated as offline, which covers the RN app's actual UI usage
/// (`isOffline` banner).
@riverpod
Stream<bool> isOffline(Ref ref) async* {
  final connectivity = Connectivity();

  final initial = await connectivity.checkConnectivity();
  yield initial.contains(ConnectivityResult.none);

  yield* connectivity.onConnectivityChanged.map(
    (results) => results.contains(ConnectivityResult.none),
  );
}
