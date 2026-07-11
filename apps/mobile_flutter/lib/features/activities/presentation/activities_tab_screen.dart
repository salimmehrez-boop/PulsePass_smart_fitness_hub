import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/activities_providers.dart';

const _typeLabels = {
  'FOOTBALL': 'Football', 'PADEL': 'Padel', 'HIKING': 'Randonnée', 'FISHING': 'Pêche',
  'RUNNING': 'Running', 'CYCLING': 'Vélo', 'TENNIS': 'Tennis', 'SWIMMING': 'Natation',
  'BASKETBALL': 'Basketball', 'VOLLEYBALL': 'Volleyball', 'YOGA': 'Yoga', 'BOXING': 'Boxe',
  'CROSSFIT': 'CrossFit', 'DANCE': 'Danse', 'PILATES': 'Pilates', 'MUSCULATION': 'Muscu',
  'TRIATHLON': 'Triathlon', 'OTHER': 'Autre',
};

/// Port of `apps/mobile/src/app/(tabs)/activities.tsx` (combined social
/// activities + tournaments listing). The create-activity wizard and detail
/// screens are Phase 4/5 — this delivers the tab's list + segmented toggle.
class ActivitiesTabScreen extends ConsumerStatefulWidget {
  const ActivitiesTabScreen({super.key});

  @override
  ConsumerState<ActivitiesTabScreen> createState() => _ActivitiesTabScreenState();
}

class _ActivitiesTabScreenState extends ConsumerState<ActivitiesTabScreen> {
  int _segment = 0; // 0 = activities, 1 = tournaments

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'ACTIVITÉS'),
      floatingActionButton: _segment == 0
          ? FloatingActionButton(
              backgroundColor: KineticColors.primary,
              onPressed: () => context.push('/activities/create'),
              child: const Icon(Icons.add, color: KineticColors.onPrimary),
            )
          : null,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            child: _SegmentedControl(
              value: _segment,
              labels: const ['Mes activités', 'Tournois'],
              onChanged: (v) => setState(() => _segment = v),
            ),
          ),
          Expanded(child: _segment == 0 ? const _ActivitiesList() : const _TournamentsList()),
        ],
      ),
    );
  }
}

class _SegmentedControl extends StatelessWidget {
  const _SegmentedControl({required this.value, required this.labels, required this.onChanged});

  final int value;
  final List<String> labels;
  final ValueChanged<int> onChanged;

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: KineticColors.surfaceContainerLow,
        borderRadius: BorderRadius.circular(KineticRadius.md),
        border: Border.all(color: KineticColors.surfaceContainerHigh),
      ),
      padding: const EdgeInsets.all(4),
      child: Row(
        children: [
          for (var i = 0; i < labels.length; i++)
            Expanded(
              child: GestureDetector(
                onTap: () => onChanged(i),
                child: Container(
                  padding: const EdgeInsets.symmetric(vertical: 10),
                  decoration: BoxDecoration(
                    color: value == i ? KineticColors.primary : Colors.transparent,
                    borderRadius: BorderRadius.circular(KineticRadius.sm),
                  ),
                  alignment: Alignment.center,
                  child: Text(
                    labels[i],
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.label,
                      color: value == i ? KineticColors.onPrimary : KineticColors.onSurfaceVariant,
                    ).copyWith(fontSize: 11),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _ActivitiesList extends ConsumerWidget {
  const _ActivitiesList();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activitiesAsync = ref.watch(myActivitiesProvider);

    return activitiesAsync.when(
      loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
      error: (e, st) => Center(
        child: Text('Impossible de charger tes activités.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
      ),
      data: (activities) {
        if (activities.isEmpty) {
          return Center(
            child: Text(
              'Aucune activité pour l\'instant.',
              style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
            ),
          );
        }
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(myActivitiesProvider),
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(KineticSpacing.lg, 0, KineticSpacing.lg, KineticSpacing.lg),
            itemCount: activities.length,
            separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
            itemBuilder: (context, i) {
              final a = activities[i];
              return PPCard(
                onTap: () => context.push('/activities/${a['id']}'),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _typeLabels[a['type']] ?? a['type'] as String? ?? '',
                            style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
                          ),
                          const SizedBox(height: 2),
                          Text(a['title'] as String? ?? '', style: AppTheme.textStyle(KineticTypographyVariant.title)),
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right, color: KineticColors.onSurfaceVariant),
                  ],
                ),
              );
            },
          ),
        );
      },
    );
  }
}

class _TournamentsList extends ConsumerWidget {
  const _TournamentsList();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tournamentsAsync = ref.watch(tournamentsProvider);

    return tournamentsAsync.when(
      loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
      error: (e, st) => Center(
        child: Text('Impossible de charger les tournois.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
      ),
      data: (tournaments) {
        if (tournaments.isEmpty) {
          return Center(
            child: Text(
              'Aucun tournoi disponible.',
              style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
            ),
          );
        }
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(tournamentsProvider),
          child: ListView.separated(
            padding: const EdgeInsets.fromLTRB(KineticSpacing.lg, 0, KineticSpacing.lg, KineticSpacing.lg),
            itemCount: tournaments.length,
            separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
            itemBuilder: (context, i) {
              final t = tournaments[i];
              return PPCard(
                onTap: () => context.push('/tournaments/${t['id']}'),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            _typeLabels[t['sport']] ?? t['sport'] as String? ?? '',
                            style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
                          ),
                          const SizedBox(height: 2),
                          Text(t['name'] as String? ?? '', style: AppTheme.textStyle(KineticTypographyVariant.title)),
                          Text(
                            '${t['currentParticipants']} / ${t['maxParticipants']} participants',
                            style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                          ),
                        ],
                      ),
                    ),
                    const Icon(Icons.chevron_right, color: KineticColors.onSurfaceVariant),
                  ],
                ),
              );
            },
          ),
        );
      },
    );
  }
}
