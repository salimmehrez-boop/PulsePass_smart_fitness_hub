import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_onboarding_header.dart';
import '../../../shared/widgets/pp_selectable_option.dart';
import '../application/onboarding_controller.dart';
import '../domain/fitness_profile.dart';

const _levels = [
  (value: FitnessLevel.beginner, label: 'Débutant', description: 'Je reprends ou je commence le sport'),
  (value: FitnessLevel.intermediate, label: 'Intermédiaire', description: 'Je pratique régulièrement'),
  (value: FitnessLevel.advanced, label: 'Avancé', description: "Je suis à l'aise sur plusieurs activités"),
  (value: FitnessLevel.athlete, label: 'Athlète', description: "Je m'entraîne de manière intensive"),
];

/// Port of `apps/mobile/src/app/(auth)/onboarding-level.tsx`.
class OnboardingLevelScreen extends ConsumerWidget {
  const OnboardingLevelScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final level = ref.watch(onboardingControllerProvider).level;
    final controller = ref.read(onboardingControllerProvider.notifier);

    return Scaffold(
      backgroundColor: KineticColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const PPOnboardingHeader(
                step: 3,
                totalSteps: 4,
                icon: Icons.bar_chart,
                title: 'Ton niveau',
                subtitle: 'Comment décrirais-tu ton niveau actuel ?',
              ),
              const SizedBox(height: KineticSpacing.lg),
              for (final l in _levels) ...[
                PPSelectableOption(
                  label: l.label,
                  description: l.description,
                  selected: level == l.value,
                  onTap: () => controller.setLevel(l.value),
                ),
                const SizedBox(height: KineticSpacing.sm),
              ],
              const SizedBox(height: KineticSpacing.md),
              PPButton(
                title: 'Continuer',
                onPressed: level != null ? () => context.push('/onboarding/frequency') : null,
              ),
              const SizedBox(height: KineticSpacing.sm),
              PPButton(
                title: 'Passer',
                variant: PPButtonVariant.ghost,
                onPressed: () => context.push('/onboarding/frequency'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
