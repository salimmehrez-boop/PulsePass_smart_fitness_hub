// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'partner_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$partnerApiHash() => r'45f6cb210c9bbca7ba60c7ffd86d931881b692ab';

/// See also [partnerApi].
@ProviderFor(partnerApi)
final partnerApiProvider = AutoDisposeProvider<PartnerApi>.internal(
  partnerApi,
  name: r'partnerApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$partnerApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef PartnerApiRef = AutoDisposeProviderRef<PartnerApi>;
String _$partnerDashboardHash() => r'056de008383dc2da14a5ed9cf3c7171d848dddb5';

/// See also [partnerDashboard].
@ProviderFor(partnerDashboard)
final partnerDashboardProvider =
    AutoDisposeFutureProvider<Map<String, dynamic>>.internal(
      partnerDashboard,
      name: r'partnerDashboardProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$partnerDashboardHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef PartnerDashboardRef =
    AutoDisposeFutureProviderRef<Map<String, dynamic>>;
String _$partnerAnalyticsHash() => r'2ac03972cf8eef28ea215530a76e0bab2afcd66b';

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

/// See also [partnerAnalytics].
@ProviderFor(partnerAnalytics)
const partnerAnalyticsProvider = PartnerAnalyticsFamily();

/// See also [partnerAnalytics].
class PartnerAnalyticsFamily extends Family<AsyncValue<Map<String, dynamic>>> {
  /// See also [partnerAnalytics].
  const PartnerAnalyticsFamily();

  /// See also [partnerAnalytics].
  PartnerAnalyticsProvider call({int days = 30}) {
    return PartnerAnalyticsProvider(days: days);
  }

  @override
  PartnerAnalyticsProvider getProviderOverride(
    covariant PartnerAnalyticsProvider provider,
  ) {
    return call(days: provider.days);
  }

  static const Iterable<ProviderOrFamily>? _dependencies = null;

  @override
  Iterable<ProviderOrFamily>? get dependencies => _dependencies;

  static const Iterable<ProviderOrFamily>? _allTransitiveDependencies = null;

  @override
  Iterable<ProviderOrFamily>? get allTransitiveDependencies =>
      _allTransitiveDependencies;

  @override
  String? get name => r'partnerAnalyticsProvider';
}

/// See also [partnerAnalytics].
class PartnerAnalyticsProvider
    extends AutoDisposeFutureProvider<Map<String, dynamic>> {
  /// See also [partnerAnalytics].
  PartnerAnalyticsProvider({int days = 30})
    : this._internal(
        (ref) => partnerAnalytics(ref as PartnerAnalyticsRef, days: days),
        from: partnerAnalyticsProvider,
        name: r'partnerAnalyticsProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$partnerAnalyticsHash,
        dependencies: PartnerAnalyticsFamily._dependencies,
        allTransitiveDependencies:
            PartnerAnalyticsFamily._allTransitiveDependencies,
        days: days,
      );

  PartnerAnalyticsProvider._internal(
    super._createNotifier, {
    required super.name,
    required super.dependencies,
    required super.allTransitiveDependencies,
    required super.debugGetCreateSourceHash,
    required super.from,
    required this.days,
  }) : super.internal();

  final int days;

  @override
  Override overrideWith(
    FutureOr<Map<String, dynamic>> Function(PartnerAnalyticsRef provider)
    create,
  ) {
    return ProviderOverride(
      origin: this,
      override: PartnerAnalyticsProvider._internal(
        (ref) => create(ref as PartnerAnalyticsRef),
        from: from,
        name: null,
        dependencies: null,
        allTransitiveDependencies: null,
        debugGetCreateSourceHash: null,
        days: days,
      ),
    );
  }

  @override
  AutoDisposeFutureProviderElement<Map<String, dynamic>> createElement() {
    return _PartnerAnalyticsProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is PartnerAnalyticsProvider && other.days == days;
  }

  @override
  int get hashCode {
    var hash = _SystemHash.combine(0, runtimeType.hashCode);
    hash = _SystemHash.combine(hash, days.hashCode);

    return _SystemHash.finish(hash);
  }
}

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
mixin PartnerAnalyticsRef
    on AutoDisposeFutureProviderRef<Map<String, dynamic>> {
  /// The parameter `days` of this provider.
  int get days;
}

class _PartnerAnalyticsProviderElement
    extends AutoDisposeFutureProviderElement<Map<String, dynamic>>
    with PartnerAnalyticsRef {
  _PartnerAnalyticsProviderElement(super.provider);

  @override
  int get days => (origin as PartnerAnalyticsProvider).days;
}

String _$partnerSlotsHash() => r'13327a6299baad5690952d25ec8c2b5997116026';

/// See also [partnerSlots].
@ProviderFor(partnerSlots)
final partnerSlotsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      partnerSlots,
      name: r'partnerSlotsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$partnerSlotsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef PartnerSlotsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$partnerCheckInsHash() => r'60fd1707604a371f590b8d4f8204f3008c570f3e';

/// See also [partnerCheckIns].
@ProviderFor(partnerCheckIns)
final partnerCheckInsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      partnerCheckIns,
      name: r'partnerCheckInsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$partnerCheckInsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef PartnerCheckInsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$partnerPayoutsHash() => r'05761dba0217481ddfb73dbc697e5206eca9d4e1';

/// See also [partnerPayouts].
@ProviderFor(partnerPayouts)
final partnerPayoutsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      partnerPayouts,
      name: r'partnerPayoutsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$partnerPayoutsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef PartnerPayoutsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$partnerFacilitiesHash() => r'49d035e9a570f566a7f40070742eab811f64dcbc';

/// See also [partnerFacilities].
@ProviderFor(partnerFacilities)
final partnerFacilitiesProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      partnerFacilities,
      name: r'partnerFacilitiesProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$partnerFacilitiesHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef PartnerFacilitiesRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
