// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'app_router.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$appRouterHash() => r'9898ada3537ff7d31b0eccd4558e7c26eb6f3e5a';

/// Auth-gated routing, mirroring `apps/mobile/src/app/_layout.tsx`'s
/// `AuthGuard`: loading -> splash; unauthenticated on a protected route ->
/// `/`; authenticated on an unauth-only route -> `/home`.
///
/// `/home` is a placeholder for the 6-tab `ShellRoute` built in Phase 3.
///
/// Copied from [appRouter].
@ProviderFor(appRouter)
final appRouterProvider = Provider<GoRouter>.internal(
  appRouter,
  name: r'appRouterProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$appRouterHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef AppRouterRef = ProviderRef<GoRouter>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
