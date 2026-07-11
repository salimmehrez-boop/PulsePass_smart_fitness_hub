// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'buddy_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$buddyApiHash() => r'07da3c122243de9732e5900ffc195c144f176ea6';

/// See also [buddyApi].
@ProviderFor(buddyApi)
final buddyApiProvider = AutoDisposeProvider<BuddyApi>.internal(
  buddyApi,
  name: r'buddyApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$buddyApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef BuddyApiRef = AutoDisposeProviderRef<BuddyApi>;
String _$buddiesHash() => r'58dec53745c5be24a623aeadd1c679197f33b4b4';

/// See also [buddies].
@ProviderFor(buddies)
final buddiesProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      buddies,
      name: r'buddiesProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$buddiesHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef BuddiesRef = AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$buddyRequestsHash() => r'37972aca893cf3d3bff11c7e38d8466f0a2bad5b';

/// See also [buddyRequests].
@ProviderFor(buddyRequests)
final buddyRequestsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      buddyRequests,
      name: r'buddyRequestsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$buddyRequestsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef BuddyRequestsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
