import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/fitness_profile_api.dart';
import '../domain/fitness_profile.dart';

part 'onboarding_controller.g.dart';

@Riverpod(keepAlive: true)
FitnessProfileApi fitnessProfileApi(Ref ref) {
  return FitnessProfileApi(apiClient: ref.watch(apiClientProvider));
}

class OnboardingData {
  const OnboardingData({
    this.goals = const [],
    this.activities = const [],
    this.level,
    this.frequency,
  });

  final List<FitnessGoal> goals;
  final List<ActivityType> activities;
  final FitnessLevel? level;
  final Frequency? frequency;

  OnboardingData copyWith({
    List<FitnessGoal>? goals,
    List<ActivityType>? activities,
    FitnessLevel? level,
    Frequency? frequency,
  }) {
    return OnboardingData(
      goals: goals ?? this.goals,
      activities: activities ?? this.activities,
      level: level ?? this.level,
      frequency: frequency ?? this.frequency,
    );
  }
}

/// Mirrors `useOnboardingStore` (`apps/mobile/src/stores/onboarding.ts`).
@riverpod
class OnboardingController extends _$OnboardingController {
  @override
  OnboardingData build() => const OnboardingData();

  void setGoals(List<FitnessGoal> goals) => state = state.copyWith(goals: goals);

  void setActivities(List<ActivityType> activities) =>
      state = state.copyWith(activities: activities);

  void setLevel(FitnessLevel level) => state = state.copyWith(level: level);

  void setFrequency(Frequency frequency) => state = state.copyWith(frequency: frequency);

  void reset() => state = const OnboardingData();

  Future<void> submit() async {
    await ref.read(fitnessProfileApiProvider).updateFitnessProfile(
          goals: state.goals,
          activities: state.activities,
          level: state.level,
          frequency: state.frequency,
        );
    reset();
  }
}
