// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'onboarding_controller.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$fitnessProfileApiHash() => r'651503abbc93250366a4a067e16de0ea10a6d889';

/// See also [fitnessProfileApi].
@ProviderFor(fitnessProfileApi)
final fitnessProfileApiProvider = Provider<FitnessProfileApi>.internal(
  fitnessProfileApi,
  name: r'fitnessProfileApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$fitnessProfileApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef FitnessProfileApiRef = ProviderRef<FitnessProfileApi>;
String _$onboardingControllerHash() =>
    r'4158f28b3e3324d438ddcdbaa38687e63b4dd041';

/// Mirrors `useOnboardingStore` (`apps/mobile/src/stores/onboarding.ts`).
///
/// Copied from [OnboardingController].
@ProviderFor(OnboardingController)
final onboardingControllerProvider =
    AutoDisposeNotifierProvider<OnboardingController, OnboardingData>.internal(
      OnboardingController.new,
      name: r'onboardingControllerProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$onboardingControllerHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

typedef _$OnboardingController = AutoDisposeNotifier<OnboardingData>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
