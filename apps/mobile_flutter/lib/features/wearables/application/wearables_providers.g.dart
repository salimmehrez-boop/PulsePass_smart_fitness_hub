// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'wearables_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$wearablesApiHash() => r'b12b89b8d66bda944df3e3feb8c6772e6edb4f49';

/// See also [wearablesApi].
@ProviderFor(wearablesApi)
final wearablesApiProvider = AutoDisposeProvider<WearablesApi>.internal(
  wearablesApi,
  name: r'wearablesApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$wearablesApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef WearablesApiRef = AutoDisposeProviderRef<WearablesApi>;
String _$healthServiceHash() => r'6de0971bd14b499e6df0482cd72e555cafba015f';

/// See also [healthService].
@ProviderFor(healthService)
final healthServiceProvider = Provider<HealthService>.internal(
  healthService,
  name: r'healthServiceProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$healthServiceHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef HealthServiceRef = ProviderRef<HealthService>;
String _$connectedWearablesHash() =>
    r'b1d6307cb8061fd3b3f30f7cf2577f378dc42048';

/// See also [connectedWearables].
@ProviderFor(connectedWearables)
final connectedWearablesProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      connectedWearables,
      name: r'connectedWearablesProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$connectedWearablesHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef ConnectedWearablesRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$healthScoreHash() => r'9ae3ffa34ee03d240c8ff6d27a9b58eaba41d456';

/// See also [healthScore].
@ProviderFor(healthScore)
final healthScoreProvider =
    AutoDisposeFutureProvider<Map<String, dynamic>>.internal(
      healthScore,
      name: r'healthScoreProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$healthScoreHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef HealthScoreRef = AutoDisposeFutureProviderRef<Map<String, dynamic>>;
String _$stravaStatusHash() => r'bfe3343156f769f6becfa0f7c2ea68aad0b6bb9b';

/// See also [stravaStatus].
@ProviderFor(stravaStatus)
final stravaStatusProvider =
    AutoDisposeFutureProvider<Map<String, dynamic>>.internal(
      stravaStatus,
      name: r'stravaStatusProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$stravaStatusHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef StravaStatusRef = AutoDisposeFutureProviderRef<Map<String, dynamic>>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
