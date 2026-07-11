// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'home_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$homeApiHash() => r'387a8f32f03aabfd71827486d511c8f0a4015b6c';

/// See also [homeApi].
@ProviderFor(homeApi)
final homeApiProvider = AutoDisposeProvider<HomeApi>.internal(
  homeApi,
  name: r'homeApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$homeApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef HomeApiRef = AutoDisposeProviderRef<HomeApi>;
String _$walletHash() => r'd7201f4ee4658b01a10b9593e3f361bb992af4f5';

/// See also [wallet].
@ProviderFor(wallet)
final walletProvider = AutoDisposeFutureProvider<Map<String, dynamic>>.internal(
  wallet,
  name: r'walletProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$walletHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef WalletRef = AutoDisposeFutureProviderRef<Map<String, dynamic>>;
String _$homeBookingsHash() => r'f2bd0590d5be2ae9eb0c876b0e4925bf40c284ff';

/// See also [homeBookings].
@ProviderFor(homeBookings)
final homeBookingsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      homeBookings,
      name: r'homeBookingsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$homeBookingsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef HomeBookingsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$badgesHash() => r'3255c08641121f892a298f1bc6c9c5b0b6e6999d';

/// See also [badges].
@ProviderFor(badges)
final badgesProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      badges,
      name: r'badgesProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$badgesHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef BadgesRef = AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
