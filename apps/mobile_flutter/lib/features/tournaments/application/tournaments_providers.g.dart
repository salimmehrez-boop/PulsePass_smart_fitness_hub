// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'tournaments_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$tournamentsApiHash() => r'5932220ea0649a6a9ec5ef69cb78555254075f03';

/// See also [tournamentsApi].
@ProviderFor(tournamentsApi)
final tournamentsApiProvider = AutoDisposeProvider<TournamentsApi>.internal(
  tournamentsApi,
  name: r'tournamentsApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$tournamentsApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef TournamentsApiRef = AutoDisposeProviderRef<TournamentsApi>;
String _$tournamentsListHash() => r'ee8b6223313cc156d849ebb370e5bf0b80300a17';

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

/// See also [tournamentsList].
@ProviderFor(tournamentsList)
const tournamentsListProvider = TournamentsListFamily();

/// See also [tournamentsList].
class TournamentsListFamily
    extends Family<AsyncValue<List<Map<String, dynamic>>>> {
  /// See also [tournamentsList].
  const TournamentsListFamily();

  /// See also [tournamentsList].
  TournamentsListProvider call({String? sport}) {
    return TournamentsListProvider(sport: sport);
  }

  @override
  TournamentsListProvider getProviderOverride(
    covariant TournamentsListProvider provider,
  ) {
    return call(sport: provider.sport);
  }

  static const Iterable<ProviderOrFamily>? _dependencies = null;

  @override
  Iterable<ProviderOrFamily>? get dependencies => _dependencies;

  static const Iterable<ProviderOrFamily>? _allTransitiveDependencies = null;

  @override
  Iterable<ProviderOrFamily>? get allTransitiveDependencies =>
      _allTransitiveDependencies;

  @override
  String? get name => r'tournamentsListProvider';
}

/// See also [tournamentsList].
class TournamentsListProvider
    extends AutoDisposeFutureProvider<List<Map<String, dynamic>>> {
  /// See also [tournamentsList].
  TournamentsListProvider({String? sport})
    : this._internal(
        (ref) => tournamentsList(ref as TournamentsListRef, sport: sport),
        from: tournamentsListProvider,
        name: r'tournamentsListProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$tournamentsListHash,
        dependencies: TournamentsListFamily._dependencies,
        allTransitiveDependencies:
            TournamentsListFamily._allTransitiveDependencies,
        sport: sport,
      );

  TournamentsListProvider._internal(
    super._createNotifier, {
    required super.name,
    required super.dependencies,
    required super.allTransitiveDependencies,
    required super.debugGetCreateSourceHash,
    required super.from,
    required this.sport,
  }) : super.internal();

  final String? sport;

  @override
  Override overrideWith(
    FutureOr<List<Map<String, dynamic>>> Function(TournamentsListRef provider)
    create,
  ) {
    return ProviderOverride(
      origin: this,
      override: TournamentsListProvider._internal(
        (ref) => create(ref as TournamentsListRef),
        from: from,
        name: null,
        dependencies: null,
        allTransitiveDependencies: null,
        debugGetCreateSourceHash: null,
        sport: sport,
      ),
    );
  }

  @override
  AutoDisposeFutureProviderElement<List<Map<String, dynamic>>> createElement() {
    return _TournamentsListProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is TournamentsListProvider && other.sport == sport;
  }

  @override
  int get hashCode {
    var hash = _SystemHash.combine(0, runtimeType.hashCode);
    hash = _SystemHash.combine(hash, sport.hashCode);

    return _SystemHash.finish(hash);
  }
}

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
mixin TournamentsListRef
    on AutoDisposeFutureProviderRef<List<Map<String, dynamic>>> {
  /// The parameter `sport` of this provider.
  String? get sport;
}

class _TournamentsListProviderElement
    extends AutoDisposeFutureProviderElement<List<Map<String, dynamic>>>
    with TournamentsListRef {
  _TournamentsListProviderElement(super.provider);

  @override
  String? get sport => (origin as TournamentsListProvider).sport;
}

String _$tournamentDetailHash() => r'13cfca92ac3e6457bc574a3256dca89d9e948ab3';

/// See also [tournamentDetail].
@ProviderFor(tournamentDetail)
const tournamentDetailProvider = TournamentDetailFamily();

/// See also [tournamentDetail].
class TournamentDetailFamily extends Family<AsyncValue<Map<String, dynamic>>> {
  /// See also [tournamentDetail].
  const TournamentDetailFamily();

  /// See also [tournamentDetail].
  TournamentDetailProvider call(String id) {
    return TournamentDetailProvider(id);
  }

  @override
  TournamentDetailProvider getProviderOverride(
    covariant TournamentDetailProvider provider,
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
  String? get name => r'tournamentDetailProvider';
}

/// See also [tournamentDetail].
class TournamentDetailProvider
    extends AutoDisposeFutureProvider<Map<String, dynamic>> {
  /// See also [tournamentDetail].
  TournamentDetailProvider(String id)
    : this._internal(
        (ref) => tournamentDetail(ref as TournamentDetailRef, id),
        from: tournamentDetailProvider,
        name: r'tournamentDetailProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$tournamentDetailHash,
        dependencies: TournamentDetailFamily._dependencies,
        allTransitiveDependencies:
            TournamentDetailFamily._allTransitiveDependencies,
        id: id,
      );

  TournamentDetailProvider._internal(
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
    FutureOr<Map<String, dynamic>> Function(TournamentDetailRef provider)
    create,
  ) {
    return ProviderOverride(
      origin: this,
      override: TournamentDetailProvider._internal(
        (ref) => create(ref as TournamentDetailRef),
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
    return _TournamentDetailProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is TournamentDetailProvider && other.id == id;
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
mixin TournamentDetailRef
    on AutoDisposeFutureProviderRef<Map<String, dynamic>> {
  /// The parameter `id` of this provider.
  String get id;
}

class _TournamentDetailProviderElement
    extends AutoDisposeFutureProviderElement<Map<String, dynamic>>
    with TournamentDetailRef {
  _TournamentDetailProviderElement(super.provider);

  @override
  String get id => (origin as TournamentDetailProvider).id;
}

String _$tournamentBracketHash() => r'7c7f81d99c2678f7573c46284e9d4a310303515d';

/// See also [tournamentBracket].
@ProviderFor(tournamentBracket)
const tournamentBracketProvider = TournamentBracketFamily();

/// See also [tournamentBracket].
class TournamentBracketFamily extends Family<AsyncValue<Map<String, dynamic>>> {
  /// See also [tournamentBracket].
  const TournamentBracketFamily();

  /// See also [tournamentBracket].
  TournamentBracketProvider call(String id) {
    return TournamentBracketProvider(id);
  }

  @override
  TournamentBracketProvider getProviderOverride(
    covariant TournamentBracketProvider provider,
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
  String? get name => r'tournamentBracketProvider';
}

/// See also [tournamentBracket].
class TournamentBracketProvider
    extends AutoDisposeFutureProvider<Map<String, dynamic>> {
  /// See also [tournamentBracket].
  TournamentBracketProvider(String id)
    : this._internal(
        (ref) => tournamentBracket(ref as TournamentBracketRef, id),
        from: tournamentBracketProvider,
        name: r'tournamentBracketProvider',
        debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
            ? null
            : _$tournamentBracketHash,
        dependencies: TournamentBracketFamily._dependencies,
        allTransitiveDependencies:
            TournamentBracketFamily._allTransitiveDependencies,
        id: id,
      );

  TournamentBracketProvider._internal(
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
    FutureOr<Map<String, dynamic>> Function(TournamentBracketRef provider)
    create,
  ) {
    return ProviderOverride(
      origin: this,
      override: TournamentBracketProvider._internal(
        (ref) => create(ref as TournamentBracketRef),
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
    return _TournamentBracketProviderElement(this);
  }

  @override
  bool operator ==(Object other) {
    return other is TournamentBracketProvider && other.id == id;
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
mixin TournamentBracketRef
    on AutoDisposeFutureProviderRef<Map<String, dynamic>> {
  /// The parameter `id` of this provider.
  String get id;
}

class _TournamentBracketProviderElement
    extends AutoDisposeFutureProviderElement<Map<String, dynamic>>
    with TournamentBracketRef {
  _TournamentBracketProviderElement(super.provider);

  @override
  String get id => (origin as TournamentBracketProvider).id;
}

// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
