import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_onboarding_header.dart';
import '../../../shared/widgets/pp_selectable_option.dart';
import '../application/onboarding_controller.dart';
import '../domain/fitness_profile.dart';

const _goals = [
  (value: FitnessGoal.weightLoss, label: 'Perdre du poids', description: 'Brûler des calories et affiner ta silhouette'),
  (value: FitnessGoal.muscleGain, label: 'Prendre du muscle', description: 'Développer ta masse musculaire'),
  (value: FitnessGoal.endurance, label: 'Améliorer mon endurance', description: 'Courir plus loin, plus longtemps'),
  (value: FitnessGoal.flexibility, label: 'Gagner en souplesse', description: 'Yoga, pilates et mobilité'),
  (value: FitnessGoal.wellness, label: 'Bien-être général', description: 'Réduire le stress et te sentir mieux'),
];

/// Port of `apps/mobile/src/app/(auth)/onboarding-goals.tsx`.
class OnboardingGoalsScreen extends ConsumerWidget {
  const OnboardingGoalsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final goals = ref.watch(onboardingControllerProvider).goals;
    final controller = ref.read(onboardingControllerProvider.notifier);

    void toggle(FitnessGoal value) {
      if (goals.contains(value)) {
        controller.setGoals(goals.where((g) => g != value).toList());
      } else if (goals.length < 3) {
        controller.setGoals([...goals, value]);
      }
    }

    return Scaffold(
      backgroundColor: KineticColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const PPOnboardingHeader(
                step: 1,
                totalSteps: 4,
                icon: Icons.flag,
                title: 'Tes objectifs',
                subtitle: "Sélectionne jusqu'à 3 objectifs fitness",
              ),
              const SizedBox(height: KineticSpacing.lg),
              for (final g in _goals) ...[
                PPSelectableOption(
                  label: g.label,
                  description: g.description,
                  selected: goals.contains(g.value),
                  onTap: () => toggle(g.value),
                ),
                const SizedBox(height: KineticSpacing.sm),
              ],
              if (goals.isNotEmpty) ...[
                const SizedBox(height: KineticSpacing.xs),
                Text(
                  '${goals.length} / 3 sélectionné${goals.length > 1 ? 's' : ''}',
                  style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)
                      .copyWith(fontSize: 11),
                ),
              ],
              const SizedBox(height: KineticSpacing.lg),
              PPButton(
                title: 'Continuer',
                onPressed: goals.isNotEmpty ? () => context.push('/onboarding/activities') : null,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
