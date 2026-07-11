import 'package:collection/collection.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_selectable_option.dart';
import '../../activities/domain/activity_types.dart';
import '../../auth/application/onboarding_controller.dart';
import '../../auth/domain/fitness_profile.dart';

const _goalLabels = {
  FitnessGoal.weightLoss: 'Perdre du poids',
  FitnessGoal.muscleGain: 'Prendre du muscle',
  FitnessGoal.endurance: 'Améliorer mon endurance',
  FitnessGoal.flexibility: 'Gagner en souplesse',
  FitnessGoal.wellness: 'Bien-être général',
};

const _levelLabels = {
  FitnessLevel.beginner: 'Débutant',
  FitnessLevel.intermediate: 'Intermédiaire',
  FitnessLevel.advanced: 'Avancé',
  FitnessLevel.athlete: 'Athlète',
};

const _frequencyLabels = {
  Frequency.daily: 'Tous les jours',
  Frequency.threeWeek: '3x par semaine',
  Frequency.twoWeek: '2x par semaine',
  Frequency.weekly: '1x par semaine',
  Frequency.occasional: 'Occasionnellement',
};

FitnessGoal? _goalFromWire(String wire) =>
    FitnessGoal.values.where((g) => g.wire == wire).firstOrNull;
ActivityType? _activityFromWire(String wire) =>
    ActivityType.values.where((a) => a.wire == wire).firstOrNull;
FitnessLevel? _levelFromWire(String wire) =>
    FitnessLevel.values.where((l) => l.wire == wire).firstOrNull;
Frequency? _frequencyFromWire(String wire) =>
    Frequency.values.where((f) => f.wire == wire).firstOrNull;

/// Port of `apps/mobile/src/app/edit-fitness.tsx` — reuses the onboarding
/// option lists/state, edited all at once on one screen instead of a wizard.
class EditFitnessScreen extends ConsumerStatefulWidget {
  const EditFitnessScreen({super.key});

  @override
  ConsumerState<EditFitnessScreen> createState() => _EditFitnessScreenState();
}

class _EditFitnessScreenState extends ConsumerState<EditFitnessScreen> {
  bool _loading = true;
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final profile = await ref.read(fitnessProfileApiProvider).getFitnessProfile();
      final controller = ref.read(onboardingControllerProvider.notifier);
      controller.setGoals(
        (profile['goals'] as List).map((g) => _goalFromWire(g as String)).nonNulls.toList(),
      );
      controller.setActivities(
        (profile['activities'] as List).map((a) => _activityFromWire(a as String)).nonNulls.toList(),
      );
      final level = _levelFromWire(profile['level'] as String);
      if (level != null) controller.setLevel(level);
      final frequency = _frequencyFromWire(profile['frequency'] as String);
      if (frequency != null) controller.setFrequency(frequency);
    } catch (_) {
      // No existing profile — start from onboarding defaults.
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await ref.read(onboardingControllerProvider.notifier).submit();
      if (mounted) context.pop();
    } catch (_) {
      setState(() => _error = 'Impossible de sauvegarder. Réessaie.');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const Scaffold(
        backgroundColor: KineticColors.background,
        body: Center(child: CircularProgressIndicator(color: KineticColors.primary)),
      );
    }

    final data = ref.watch(onboardingControllerProvider);
    final controller = ref.read(onboardingControllerProvider.notifier);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: AppBar(
        backgroundColor: KineticColors.background,
        title: Text('PROFIL FITNESS', style: AppTheme.textStyle(KineticTypographyVariant.label)),
        leading: IconButton(icon: const Icon(Icons.arrow_back), onPressed: () => context.pop()),
      ),
      body: ListView(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        children: [
          Text('Objectifs', style: AppTheme.textStyle(KineticTypographyVariant.title)),
          const SizedBox(height: KineticSpacing.sm),
          for (final g in FitnessGoal.values) ...[
            PPSelectableOption(
              label: _goalLabels[g]!,
              selected: data.goals.contains(g),
              onTap: () {
                final goals = data.goals.contains(g)
                    ? data.goals.where((x) => x != g).toList()
                    : (data.goals.length < 3 ? [...data.goals, g] : data.goals);
                controller.setGoals(goals);
              },
            ),
            const SizedBox(height: KineticSpacing.xs),
          ],
          const SizedBox(height: KineticSpacing.lg),
          Text('Activités', style: AppTheme.textStyle(KineticTypographyVariant.title)),
          const SizedBox(height: KineticSpacing.sm),
          for (final a in ActivityType.values) ...[
            PPSelectableOption(
              label: activityTypeLabels[a.wire] ?? a.wire,
              selected: data.activities.contains(a),
              onTap: () {
                final activities = data.activities.contains(a)
                    ? data.activities.where((x) => x != a).toList()
                    : [...data.activities, a];
                controller.setActivities(activities);
              },
            ),
            const SizedBox(height: KineticSpacing.xs),
          ],
          const SizedBox(height: KineticSpacing.lg),
          Text('Niveau', style: AppTheme.textStyle(KineticTypographyVariant.title)),
          const SizedBox(height: KineticSpacing.sm),
          for (final l in FitnessLevel.values) ...[
            PPSelectableOption(label: _levelLabels[l]!, selected: data.level == l, onTap: () => controller.setLevel(l)),
            const SizedBox(height: KineticSpacing.xs),
          ],
          const SizedBox(height: KineticSpacing.lg),
          Text('Fréquence', style: AppTheme.textStyle(KineticTypographyVariant.title)),
          const SizedBox(height: KineticSpacing.sm),
          for (final f in Frequency.values) ...[
            PPSelectableOption(label: _frequencyLabels[f]!, selected: data.frequency == f, onTap: () => controller.setFrequency(f)),
            const SizedBox(height: KineticSpacing.xs),
          ],
          if (_error != null) ...[
            const SizedBox(height: KineticSpacing.md),
            Text(_error!, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
          ],
          const SizedBox(height: KineticSpacing.lg),
          PPButton(title: 'Enregistrer', onPressed: _save, loading: _saving),
        ],
      ),
    );
  }
}
