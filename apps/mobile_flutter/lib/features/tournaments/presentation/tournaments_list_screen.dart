import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/tournaments_providers.dart';
import '../data/tournaments_api.dart';

const _sportFilters = [null, 'PADEL', 'TENNIS', 'FOOTBALL', 'BASKETBALL'];

/// Port of `apps/mobile/src/app/tournaments/index.tsx`. Always filters
/// `status=OPEN` (no status picker in the RN UI) plus a curated sport-chip
/// row (subset of all 8 sports, matching `SPORT_FILTERS` in the original).
class TournamentsListScreen extends ConsumerStatefulWidget {
  const TournamentsListScreen({super.key});

  @override
  ConsumerState<TournamentsListScreen> createState() => _TournamentsListScreenState();
}

class _TournamentsListScreenState extends ConsumerState<TournamentsListScreen> {
  String? _sport;

  @override
  Widget build(BuildContext context) {
    final tournamentsAsync = ref.watch(tournamentsListProvider(sport: _sport));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'TOURNOIS', showBack: true, onBack: () => context.pop()),
      floatingActionButton: FloatingActionButton(
        backgroundColor: KineticColors.primary,
        onPressed: () => context.push('/tournaments/create'),
        child: const Icon(Icons.add, color: KineticColors.onPrimary),
      ),
      body: Column(
        children: [
          SizedBox(
            height: 48,
            child: ListView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: KineticSpacing.lg),
              children: [
                for (final sport in _sportFilters) ...[
                  ChoiceChip(
                    label: Text(sport == null ? 'Tous' : (tournamentSportLabels[sport] ?? sport)),
                    selected: _sport == sport,
                    onSelected: (_) => setState(() => _sport = sport),
                    selectedColor: KineticColors.primary,
                    labelStyle: TextStyle(color: _sport == sport ? KineticColors.onPrimary : KineticColors.onSurfaceVariant),
                    backgroundColor: KineticColors.surfaceContainerLow,
                  ),
                  const SizedBox(width: 8),
                ],
              ],
            ),
          ),
          Expanded(
            child: tournamentsAsync.when(
              loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
              error: (e, st) => Center(
                child: Text('Impossible de charger les tournois.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
              ),
              data: (tournaments) {
                if (tournaments.isEmpty) {
                  return Center(
                    child: Text('Aucun tournoi disponible.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
                  );
                }
                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(tournamentsListProvider(sport: _sport)),
                  child: ListView.separated(
                    padding: const EdgeInsets.all(KineticSpacing.lg),
                    itemCount: tournaments.length,
                    separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
                    itemBuilder: (context, i) {
                      final t = tournaments[i];
                      return PPCard(
                        onTap: () => context.push('/tournaments/${t['id']}'),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  tournamentSportLabels[t['sport']] ?? t['sport'] as String,
                                  style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
                                ),
                                const Spacer(),
                                Text(
                                  tournamentStatusLabels[t['status']] ?? t['status'] as String,
                                  style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                                ),
                              ],
                            ),
                            const SizedBox(height: 4),
                            Text(t['name'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
                            Text(
                              tournamentFormatLabels[t['format']] ?? t['format'] as String,
                              style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${t['currentParticipants']} / ${t['maxParticipants']} participants',
                              style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
