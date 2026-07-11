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

const _activities = [
  (value: ActivityType.yoga, label: 'Yoga', description: 'Postures, respiration et méditation'),
  (value: ActivityType.padel, label: 'Padel', description: 'Sport de raquette en double'),
  (value: ActivityType.swimming, label: 'Natation', description: 'Cardio complet à faible impact'),
  (value: ActivityType.crossfit, label: 'CrossFit', description: 'Entraînement fonctionnel intense'),
  (value: ActivityType.running, label: 'Running', description: 'Course à pied indoor et outdoor'),
  (value: ActivityType.pilates, label: 'Pilates', description: 'Gainage, posture et renforcement'),
  (value: ActivityType.musculation, label: 'Musculation', description: 'Poids libres et machines'),
  (value: ActivityType.boxing, label: 'Boxe', description: 'Cardio et technique de frappe'),
  (value: ActivityType.dance, label: 'Danse', description: 'Rythme, expression et cardio'),
];

/// Port of `apps/mobile/src/app/(auth)/onboarding-activities.tsx`.
class OnboardingActivitiesScreen extends ConsumerWidget {
  const OnboardingActivitiesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activities = ref.watch(onboardingControllerProvider).activities;
    final controller = ref.read(onboardingControllerProvider.notifier);

    void toggle(ActivityType value) {
      if (activities.contains(value)) {
        controller.setActivities(activities.where((a) => a != value).toList());
      } else {
        controller.setActivities([...activities, value]);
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
                step: 2,
                totalSteps: 4,
                icon: Icons.sports,
                title: 'Tes activités',
                subtitle: "Choisis les sports qui t'intéressent",
              ),
              const SizedBox(height: KineticSpacing.lg),
              for (final a in _activities) ...[
                PPSelectableOption(
                  label: a.label,
                  description: a.description,
                  selected: activities.contains(a.value),
                  onTap: () => toggle(a.value),
                ),
                const SizedBox(height: KineticSpacing.sm),
              ],
              if (activities.isNotEmpty) ...[
                const SizedBox(height: KineticSpacing.xs),
                Text(
                  '${activities.length} activité${activities.length > 1 ? 's' : ''} sélectionnée${activities.length > 1 ? 's' : ''}',
                  style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)
                      .copyWith(fontSize: 11),
                ),
              ],
              const SizedBox(height: KineticSpacing.lg),
              PPButton(
                title: 'Continuer',
                onPressed: activities.isNotEmpty ? () => context.push('/onboarding/level') : null,
              ),
              const SizedBox(height: KineticSpacing.sm),
              PPButton(
                title: 'Passer',
                variant: PPButtonVariant.ghost,
                onPressed: () => context.push('/onboarding/level'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
