// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'bookings_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$bookingsApiHash() => r'0037cfaecfba5d1ed5fb3239006797c35a49e18d';

/// See also [bookingsApi].
@ProviderFor(bookingsApi)
final bookingsApiProvider = AutoDisposeProvider<BookingsApi>.internal(
  bookingsApi,
  name: r'bookingsApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$bookingsApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef BookingsApiRef = AutoDisposeProviderRef<BookingsApi>;
String _$facilityApiHash() => r'9c2bdf71a2e905f0851a25739ec4eabdb97efc73';

/// See also [facilityApi].
@ProviderFor(facilityApi)
final facilityApiProvider = AutoDisposeProvider<FacilityApi>.internal(
  facilityApi,
  name: r'facilityApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$facilityApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef FacilityApiRef = AutoDisposeProviderRef<FacilityApi>;
String _$myBookingsHash() => r'861a43507b2df5d1b417194976ca05151b6abb54';

/// See also [myBookings].
@ProviderFor(myBookings)
final myBookingsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      myBookings,
      name: r'myBookingsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$myBookingsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef MyBookingsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$myTicketsHash() => r'39ab6a9012b481608e22ce53fbec7f47707c228b';

/// See also [myTickets].
@ProviderFor(myTickets)
final myTicketsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      myTickets,
      name: r'myTicketsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$myTicketsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef MyTicketsRef = AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$facilityDetailHash() => r'a5f388976c6046f1cac77be46f65c5e2889269fc';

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

/// See also [facilityDetail].
@ProviderFor(facilityDetail)
const facilityDetailProvider = FacilityDetailFamily();

/// See also [facilityDetail].
class FacilityDetailFamily extends Family<AsyncValue<Map<String, dynamic>>> {
  /// See also [facilityDetail].
  const FacilityDetailFamily();

  /// See also [facilityDetail].
  FacilityDetailProvider call(String id) {
    return FacilityDetailProvider(id);
  }

  @override
  FacilityDetailProvider getProviderOverride(
    covariant FacilityDetailProvider provider,
  ) {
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
  String? get name => r'facilityDetailProvider';
}

/// See also [facilityDetail].
class FacilityDetailProvider
    extends AutoDisposeFutureProvider<Map<String, dynamic>> {
  /// See also [facilityDetail].
  FacilityDetailProvider(String id)
    : this._internal(
        (ref) => facilityDetail(ref as FacilityDetailRef, id),
        from: facilityDetailProvider,
        name: r'facilityDetailProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$facilityDetailHash,
        dependencies: FacilityDetailFamily._dependencies,
        allTransitiveDependencies:
            FacilityDetailFamily._allTransitiveDependencies,
        id: id,
      );

  FacilityDetailProvider._internal(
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
    FutureOr<Map<String, dynamic>> Function(FacilityDetailRef provider) create,
  ) {
    return ProviderOverride(
      origin: this,
      override: FacilityDetailProvider._internal(
        (ref) => create(ref as FacilityDetailRef),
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
    return _FacilityDetailProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is FacilityDetailProvider && other.id == id;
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
mixin FacilityDetailRef on AutoDisposeFutureProviderRef<Map<String, dynamic>> {
  /// The parameter `id` of this provider.
  String get id;
}

class _FacilityDetailProviderElement
    extends AutoDisposeFutureProviderElement<Map<String, dynamic>>
    with FacilityDetailRef {
  _FacilityDetailProviderElement(super.provider);

  @override
  String get id => (origin as FacilityDetailProvider).id;
}

String _$facilitySlotsHash() => r'9802e0a3285cb3547254749b55a7bf0fcc1f5770';

/// See also [facilitySlots].
@ProviderFor(facilitySlots)
const facilitySlotsProvider = FacilitySlotsFamily();

/// See also [facilitySlots].
class FacilitySlotsFamily
    extends Family<AsyncValue<List<Map<String, dynamic>>>> {
  /// See also [facilitySlots].
  const FacilitySlotsFamily();

  /// See also [facilitySlots].
  FacilitySlotsProvider call(String id) {
    return FacilitySlotsProvider(id);
  }

  @override
  FacilitySlotsProvider getProviderOverride(
    covariant FacilitySlotsProvider provider,
  ) {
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
  String? get name => r'facilitySlotsProvider';
}

/// See also [facilitySlots].
class FacilitySlotsProvider
    extends AutoDisposeFutureProvider<List<Map<String, dynamic>>> {
  /// See also [facilitySlots].
  FacilitySlotsProvider(String id)
    : this._internal(
        (ref) => facilitySlots(ref as FacilitySlotsRef, id),
        from: facilitySlotsProvider,
        name: r'facilitySlotsProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$facilitySlotsHash,
        dependencies: FacilitySlotsFamily._dependencies,
        allTransitiveDependencies:
            FacilitySlotsFamily._allTransitiveDependencies,
        id: id,
      );

  FacilitySlotsProvider._internal(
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
    FutureOr<List<Map<String, dynamic>>> Function(FacilitySlotsRef provider)
    create,
  ) {
    return ProviderOverride(
      origin: this,
      override: FacilitySlotsProvider._internal(
        (ref) => create(ref as FacilitySlotsRef),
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
  AutoDisposeFutureProviderElement<List<Map<String, dynamic>>> createElement() {
    return _FacilitySlotsProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is FacilitySlotsProvider && other.id == id;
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
mixin FacilitySlotsRef
    on AutoDisposeFutureProviderRef<List<Map<String, dynamic>>> {
  /// The parameter `id` of this provider.
  String get id;
}

class _FacilitySlotsProviderElement
    extends AutoDisposeFutureProviderElement<List<Map<String, dynamic>>>
    with FacilitySlotsRef {
  _FacilitySlotsProviderElement(super.provider);

  @override
  String get id => (origin as FacilitySlotsProvider).id;
}

String _$slotHash() => r'54ebc0d3120f30aea3129e70346e467627e9a46d';

/// See also [slot].
@ProviderFor(slot)
const slotProvider = SlotFamily();

/// See also [slot].
class SlotFamily extends Family<AsyncValue<Map<String, dynamic>>> {
  /// See also [slot].
  const SlotFamily();

  /// See also [slot].
  SlotProvider call(String facilityId, String slotId) {
    return SlotProvider(facilityId, slotId);
  }

  @override
  SlotProvider getProviderOverride(covariant SlotProvider provider) {
    return call(provider.facilityId, provider.slotId);
  }

  static const Iterable<ProviderOrFamily>? _dependencies = null;

  @override
  Iterable<ProviderOrFamily>? get dependencies => _dependencies;

  static const Iterable<ProviderOrFamily>? _allTransitiveDependencies = null;

  @override
  Iterable<ProviderOrFamily>? get allTransitiveDependencies =>
      _allTransitiveDependencies;

  @override
  String? get name => r'slotProvider';
}

/// See also [slot].
class SlotProvider extends AutoDisposeFutureProvider<Map<String, dynamic>> {
  /// See also [slot].
  SlotProvider(String facilityId, String slotId)
    : this._internal(
        (ref) => slot(ref as SlotRef, facilityId, slotId),
        from: slotProvider,
        name: r'slotProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$slotHash,
        dependencies: SlotFamily._dependencies,
        allTransitiveDependencies: SlotFamily._allTransitiveDependencies,
        facilityId: facilityId,
        slotId: slotId,
      );

  SlotProvider._internal(
    super._createNotifier, {
    required super.name,
    required super.dependencies,
    required super.allTransitiveDependencies,
    required super.debugGetCreateSourceHash,
    required super.from,
    required this.facilityId,
    required this.slotId,
  }) : super.internal();

  final String facilityId;
  final String slotId;

  @override
  Override overrideWith(
    FutureOr<Map<String, dynamic>> Function(SlotRef provider) create,
  ) {
    return ProviderOverride(
      origin: this,
      override: SlotProvider._internal(
        (ref) => create(ref as SlotRef),
        from: from,
        name: null,
        dependencies: null,
        allTransitiveDependencies: null,
        debugGetCreateSourceHash: null,
        facilityId: facilityId,
        slotId: slotId,
      ),
    );
  }

  @override
  AutoDisposeFutureProviderElement<Map<String, dynamic>> createElement() {
    return _SlotProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is SlotProvider &&
        other.facilityId == facilityId &&
        other.slotId == slotId;
  }

  @override
  int get hashCode {
    var hash = _SystemHash.combine(0, runtimeType.hashCode);
    hash = _SystemHash.combine(hash, facilityId.hashCode);
    hash = _SystemHash.combine(hash, slotId.hashCode);

    return _SystemHash.finish(hash);
  }
}

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
mixin SlotRef on AutoDisposeFutureProviderRef<Map<String, dynamic>> {
  /// The parameter `facilityId` of this provider.
  String get facilityId;

  /// The parameter `slotId` of this provider.
  String get slotId;
}

class _SlotProviderElement
    extends AutoDisposeFutureProviderElement<Map<String, dynamic>>
    with SlotRef {
  _SlotProviderElement(super.provider);

  @override
  String get facilityId => (origin as SlotProvider).facilityId;
  @override
  String get slotId => (origin as SlotProvider).slotId;
}

// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
