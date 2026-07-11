// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'activity_detail_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$activityDetailApiHash() => r'bc4dbacf0e8c84d12354570762c3a6f626705057';

/// See also [activityDetailApi].
@ProviderFor(activityDetailApi)
final activityDetailApiProvider =
    AutoDisposeProvider<ActivityDetailApi>.internal(
      activityDetailApi,
      name: r'activityDetailApiProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$activityDetailApiHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef ActivityDetailApiRef = AutoDisposeProviderRef<ActivityDetailApi>;
String _$activityHash() => r'33116ea40ec38f207c2a23dc9d26a3b141a0dab4';

/// Copied from Dart SDK
class _SystemHash {
  _SystemHash._();

  static int combine(int hash, int value) {
    // ignore: parameter_assignments
    hash = 0x1fffffff & (hash + value);
    // ignore: parameter_assignments
    hash = 0x1fffffff & (hash + ((0x0007ffff & hash) << 10));
    return hash ^ (hash >> 6);
  }

  static int finish(int hash) {
    // ignore: parameter_assignments
    hash = 0x1fffffff & (hash + ((0x03ffffff & hash) << 3));
    // ignore: parameter_assignments
    hash = hash ^ (hash >> 11);
    return 0x1fffffff & (hash + ((0x00003fff & hash) << 15));
  }
}

/// See also [activity].
@ProviderFor(activity)
const activityProvider = ActivityFamily();

/// See also [activity].
class ActivityFamily extends Family<AsyncValue<Map<String, dynamic>>> {
  /// See also [activity].
  const ActivityFamily();

  /// See also [activity].
  ActivityProvider call(String id) {
    return ActivityProvider(id);
  }

  @override
  ActivityProvider getProviderOverride(covariant ActivityProvider provider) {
    return call(provider.id);
  }

  static const Iterable<ProviderOrFamily>? _dependencies = null;

  @override
  Iterable<ProviderOrFamily>? get dependencies => _dependencies;

  static const Iterable<ProviderOrFamily>? _allTransitiveDependencies = null;

  @override
  Iterable<ProviderOrFamily>? get allTransitiveDependencies =>
      _allTransitiveDependencies;

  @override
  String? get name => r'activityProvider';
}

/// See also [activity].
class ActivityProvider extends AutoDisposeFutureProvider<Map<String, dynamic>> {
  /// See also [activity].
  ActivityProvider(String id)
    : this._internal(
        (ref) => activity(ref as ActivityRef, id),
        from: activityProvider,
        name: r'activityProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$activityHash,
        dependencies: ActivityFamily._dependencies,
        allTransitiveDependencies: ActivityFamily._allTransitiveDependencies,
        id: id,
      );

  ActivityProvider._internal(
    super._createNotifier, {
    required super.name,
    required super.dependencies,
    required super.allTransitiveDependencies,
    required super.debugGetCreateSourceHash,
    required super.from,
    required this.id,
  }) : super.internal();

  final String id;

  @override
  Override overrideWith(
    FutureOr<Map<String, dynamic>> Function(ActivityRef provider) create,
  ) {
    return ProviderOverride(
      origin: this,
      override: ActivityProvider._internal(
        (ref) => create(ref as ActivityRef),
        from: from,
        name: null,
        dependencies: null,
        allTransitiveDependencies: null,
        debugGetCreateSourceHash: null,
        id: id,
      ),
    );
  }

  @override
  AutoDisposeFutureProviderElement<Map<String, dynamic>> createElement() {
    return _ActivityProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is ActivityProvider && other.id == id;
  }

  @override
  int get hashCode {
    var hash = _SystemHash.combine(0, runtimeType.hashCode);
    hash = _SystemHash.combine(hash, id.hashCode);

    return _SystemHash.finish(hash);
  }
}

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
mixin ActivityRef on AutoDisposeFutureProviderRef<Map<String, dynamic>> {
  /// The parameter `id` of this provider.
  String get id;
}

class _ActivityProviderElement
    extends AutoDisposeFutureProviderElement<Map<String, dynamic>>
    with ActivityRef {
  _ActivityProviderElement(super.provider);

  @override
  String get id => (origin as ActivityProvider).id;
}

// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
