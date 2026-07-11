// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'community_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$communityApiHash() => r'4f69b6fc07ea99ff53f1d24817136bd4c5f6268f';

/// See also [communityApi].
@ProviderFor(communityApi)
final communityApiProvider = AutoDisposeProvider<CommunityApi>.internal(
  communityApi,
  name: r'communityApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$communityApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef CommunityApiRef = AutoDisposeProviderRef<CommunityApi>;
String _$buddySessionsHash() => r'6bf24e91fd304d677ba02df91b76984aee00c39d';

/// See also [buddySessions].
@ProviderFor(buddySessions)
final buddySessionsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      buddySessions,
      name: r'buddySessionsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$buddySessionsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef BuddySessionsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
