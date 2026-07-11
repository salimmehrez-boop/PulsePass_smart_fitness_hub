// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'activities_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$activitiesApiHash() => r'2896d8e2905e2bbcfccfb0057859f8496b94f0fb';

/// See also [activitiesApi].
@ProviderFor(activitiesApi)
final activitiesApiProvider = AutoDisposeProvider<ActivitiesApi>.internal(
  activitiesApi,
  name: r'activitiesApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$activitiesApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef ActivitiesApiRef = AutoDisposeProviderRef<ActivitiesApi>;
String _$myActivitiesHash() => r'165f990b9b24486e7d6102aaec5176bf191185d6';

/// See also [myActivities].
@ProviderFor(myActivities)
final myActivitiesProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      myActivities,
      name: r'myActivitiesProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$myActivitiesHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef MyActivitiesRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$tournamentsHash() => r'ff7050a583e1f080733acf05a95944f92b03366e';

/// See also [tournaments].
@ProviderFor(tournaments)
final tournamentsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      tournaments,
      name: r'tournamentsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$tournamentsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef TournamentsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
