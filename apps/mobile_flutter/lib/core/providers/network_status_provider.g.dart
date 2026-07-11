// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'network_status_provider.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$isOfflineHash() => r'f3ab61b2364ef395d7698bdc3fd670c1915f4cf9';

/// Port of `apps/mobile/src/hooks/useNetworkStatus.ts`. `connectivity_plus`
/// only reports interface-level connectivity (no real reachability probe
/// like RN's NetInfo `isInternetReachable`) — `ConnectivityResult.none`
/// is treated as offline, which covers the RN app's actual UI usage
/// (`isOffline` banner).
///
/// Copied from [isOffline].
@ProviderFor(isOffline)
final isOfflineProvider = AutoDisposeStreamProvider<bool>.internal(
  isOffline,
  name: r'isOfflineProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$isOfflineHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef IsOfflineRef = AutoDisposeStreamProviderRef<bool>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
