import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
import '../application/tournaments_providers.dart';
import '../data/tournaments_api.dart';

const _matchStatusColors = {
  'SCHEDULED': KineticColors.onSurfaceVariant,
  'IN_PROGRESS': Color(0xFFFFBB00),
  'COMPLETED': KineticColors.success,
  'DISPUTED': KineticColors.error,
  'CANCELLED': KineticColors.onSurfaceVariant,
};

/// Port of `apps/mobile/src/app/tournaments/[id].tsx` (participants + bracket
/// + ranking tabs, join/leave/publish, score-entry entry point).
class TournamentDetailScreen extends ConsumerStatefulWidget {
  const TournamentDetailScreen({super.key, required this.tournamentId});

  final String tournamentId;

  @override
  ConsumerState<TournamentDetailScreen> createState() => _TournamentDetailScreenState();
}

class _TournamentDetailScreenState extends ConsumerState<TournamentDetailScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabController = TabController(length: 3, vsync: this);

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final tournamentAsync = ref.watch(tournamentDetailProvider(widget.tournamentId));
    final bracketAsync = ref.watch(tournamentBracketProvider(widget.tournamentId));
    final myId = ref.watch(authControllerProvider).user?.id;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'TOURNOI', showBack: true, onBack: () => context.pop()),
      body: tournamentAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text('Impossible de charger le tournoi.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (tournament) {
          final participants = (tournament['participants'] as List? ?? []).cast<Map<String, dynamic>>();
          final matches = (tournament['matches'] as List? ?? []).cast<Map<String, dynamic>>();
          final isParticipant = participants.any((p) => p['user']?['id'] == myId && p['status'] == 'ACTIVE');
          final canJoin = tournament['status'] == 'OPEN' || tournament['status'] == 'DRAFT';
          final hasOngoingMatch = matches.any((m) =>
              (m['status'] == 'SCHEDULED' || m['status'] == 'DISPUTED') &&
              (m['homeParticipant']?['id'] == myId || m['awayParticipant']?['id'] == myId));

          Future<void> reload() async {
            ref.invalidate(tournamentDetailProvider(widget.tournamentId));
            ref.invalidate(tournamentBracketProvider(widget.tournamentId));
          }

          return Column(
            children: [
              Padding(
                padding: const EdgeInsets.all(KineticSpacing.lg),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(tournament['name'] as String, style: AppTheme.textStyle(KineticTypographyVariant.headline)),
                    const SizedBox(height: 4),
                    Text(
                      '${tournamentSportLabels[tournament['sport']] ?? tournament['sport']} · ${tournamentFormatLabels[tournament['format']] ?? tournament['format']}',
                      style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                    ),
                  ],
                ),
              ),
              TabBar(
                controller: _tabController,
                labelColor: KineticColors.primary,
                unselectedLabelColor: KineticColors.onSurfaceVariant,
                indicatorColor: KineticColors.primary,
                tabs: const [Tab(text: 'Participants'), Tab(text: 'Bracket'), Tab(text: 'Classement')],
              ),
              Expanded(
                child: TabBarView(
                  controller: _tabController,
                  children: [
                    _ParticipantsTab(participants: participants, myId: myId),
                    bracketAsync.when(
                      loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
                      error: (e, st) => Center(child: Text('Bracket indisponible.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
                      data: (bracket) => _BracketTab(bracket: bracket, format: tournament['format'] as String),
                    ),
                    _RankingTab(ranking: (tournament['ranking'] as List? ?? []).cast<Map<String, dynamic>>()),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(KineticSpacing.lg),
                child: Column(
                  children: [
                    if (tournament['status'] == 'DRAFT')
                      PPButton(
                        title: 'Publier',
                        onPressed: () async {
                          await ref.read(tournamentsApiProvider).publishTournament(widget.tournamentId);
                          reload();
                        },
                      ),
                    if (canJoin) ...[
                      const SizedBox(height: KineticSpacing.sm),
                      PPButton(
                        title: isParticipant ? 'Se retirer' : 'Rejoindre',
                        variant: isParticipant ? PPButtonVariant.danger : PPButtonVariant.primary,
                        onPressed: () async {
                          if (isParticipant) {
                            await ref.read(tournamentsApiProvider).withdrawTournament(widget.tournamentId);
                          } else {
                            await ref.read(tournamentsApiProvider).joinTournament(widget.tournamentId);
                          }
                          reload();
                        },
                      ),
                    ],
                    if (hasOngoingMatch) ...[
                      const SizedBox(height: KineticSpacing.sm),
                      PPButton(
                        title: 'Saisir un score',
                        variant: PPButtonVariant.secondary,
                        onPressed: () => context.push('/tournaments/${widget.tournamentId}/score'),
                      ),
                    ],
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _ParticipantsTab extends StatelessWidget {
  const _ParticipantsTab({required this.participants, required this.myId});

  final List<Map<String, dynamic>> participants;
  final String? myId;

  @override
  Widget build(BuildContext context) {
    if (participants.isEmpty) {
      return Center(child: Text('Aucun participant.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(KineticSpacing.lg),
      itemCount: participants.length,
      itemBuilder: (context, i) {
        final p = participants[i];
        final user = p['user'] as Map<String, dynamic>;
        final name = '${user['firstName'] ?? ''} ${user['lastName'] ?? ''}'.trim();
        final isMe = user['id'] == myId;
        return ListTile(
          leading: Text('${i + 1}', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)),
          title: Text(name.isNotEmpty ? name : 'Sportif', style: AppTheme.textStyle(KineticTypographyVariant.body)),
          trailing: isMe
              ? Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(color: KineticColors.primary, borderRadius: BorderRadius.circular(KineticRadius.full)),
                  child: Text('MOI', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onPrimary).copyWith(fontSize: 10)),
                )
              : null,
        );
      },
    );
  }
}

class _BracketTab extends StatelessWidget {
  const _BracketTab({required this.bracket, required this.format});

  final Map<String, dynamic> bracket;
  final String format;

  @override
  Widget build(BuildContext context) {
    if (format == 'ROUND_ROBIN') {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          child: Text(
            'Format championnat — consulte le classement pour suivre les résultats.',
            textAlign: TextAlign.center,
            style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
          ),
        ),
      );
    }
    final rounds = (bracket['rounds'] as List? ?? []).cast<Map<String, dynamic>>();
    return ListView(
      padding: const EdgeInsets.all(KineticSpacing.lg),
      children: [
        for (final round in rounds) ...[
          Text(
            format == 'GROUPS_THEN_FINAL' && round['round'] == 2 ? 'FINALE' : 'Round ${round['round']}',
            style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
          ),
          const SizedBox(height: KineticSpacing.sm),
          for (final match in (round['matches'] as List).cast<Map<String, dynamic>>()) ...[
            PPCard(
              child: Row(
                children: [
                  Expanded(
                    child: Text(
                      '${match['homeParticipant']?['name'] ?? '—'} vs ${match['awayParticipant']?['name'] ?? '—'}',
                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                    ),
                  ),
                  Text(
                    '${match['homeScore'] ?? '-'} : ${match['awayScore'] ?? '-'}',
                    style: AppTheme.textStyle(KineticTypographyVariant.title),
                  ),
                  const SizedBox(width: KineticSpacing.sm),
                  Text(
                    matchStatusLabels[match['status']] ?? match['status'] as String,
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.caption,
                      color: _matchStatusColors[match['status']] ?? KineticColors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: KineticSpacing.sm),
          ],
          const SizedBox(height: KineticSpacing.md),
        ],
      ],
    );
  }
}

class _RankingTab extends StatelessWidget {
  const _RankingTab({required this.ranking});

  final List<Map<String, dynamic>> ranking;

  @override
  Widget build(BuildContext context) {
    if (ranking.isEmpty) {
      return Center(child: Text('Classement indisponible.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)));
    }
    return ListView.builder(
      padding: const EdgeInsets.all(KineticSpacing.lg),
      itemCount: ranking.length,
      itemBuilder: (context, i) {
        final r = ranking[i];
        return ListTile(
          leading: Text('${i + 1}', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)),
          title: Text(r['name'] as String? ?? '', style: AppTheme.textStyle(KineticTypographyVariant.body)),
          trailing: r['points'] != null
              ? Text('${r['points']} pts', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant))
              : null,
        );
      },
    );
  }
}
