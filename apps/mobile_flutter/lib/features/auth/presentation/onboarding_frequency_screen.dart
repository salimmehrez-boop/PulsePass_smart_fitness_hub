import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_onboarding_header.dart';
import '../../../shared/widgets/pp_selectable_option.dart';
import '../application/onboarding_controller.dart';
import '../domain/fitness_profile.dart';
import 'widgets/auth_scaffold.dart';

const _frequencies = [
  (value: Frequency.daily, label: 'Tous les jours', description: 'Objectif élite — 7 séances / semaine'),
  (value: Frequency.threeWeek, label: '3 fois par semaine', description: 'Rythme optimal pour progresser vite'),
  (value: Frequency.twoWeek, label: '2 fois par semaine', description: 'Idéal pour rester actif régulièrement'),
  (value: Frequency.weekly, label: 'Une fois par semaine', description: 'Pour commencer en douceur'),
  (value: Frequency.occasional, label: "À l'occasion", description: "Quand l'envie est là"),
];

/// Port of `apps/mobile/src/app/(auth)/onboarding-frequency.tsx`.
class OnboardingFrequencyScreen extends ConsumerStatefulWidget {
  const OnboardingFrequencyScreen({super.key});

  @override
  ConsumerState<OnboardingFrequencyScreen> createState() => _OnboardingFrequencyScreenState();
}

class _OnboardingFrequencyScreenState extends ConsumerState<OnboardingFrequencyScreen> {
  bool _isLoading = false;
  String? _error;

  Future<void> _handleFinish() async {
    final data = ref.read(onboardingControllerProvider);
    if (data.frequency == null || data.level == null) return;

    setState(() {
      _error = null;
      _isLoading = true;
    });
    try {
      await ref.read(onboardingControllerProvider.notifier).submit();
      if (mounted) context.go('/home');
    } catch (_) {
      setState(() => _error = 'Impossible de sauvegarder ton profil. Réessaie.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final frequency = ref.watch(onboardingControllerProvider).frequency;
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
                step: 4,
                totalSteps: 4,
                icon: Icons.calendar_today,
                title: 'Ta fréquence',
                subtitle: "Combien de fois par semaine veux-tu t'entraîner ?",
              ),
              const SizedBox(height: KineticSpacing.lg),
              for (final f in _frequencies) ...[
                PPSelectableOption(
                  label: f.label,
                  description: f.description,
                  selected: frequency == f.value,
                  onTap: () => controller.setFrequency(f.value),
                ),
                const SizedBox(height: KineticSpacing.sm),
              ],
              if (_error != null) ...[
                const SizedBox(height: KineticSpacing.sm),
                AuthErrorBanner(_error!),
              ],
              const SizedBox(height: KineticSpacing.md),
              PPButton(
                title: 'Terminer',
                onPressed: frequency != null ? _handleFinish : null,
                loading: _isLoading,
              ),
              const SizedBox(height: KineticSpacing.sm),
              PPButton(
                title: 'Passer',
                variant: PPButtonVariant.ghost,
                onPressed: () => context.go('/home'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
