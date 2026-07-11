import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
import '../application/tournaments_providers.dart';

/// Port of `apps/mobile/src/app/tournaments/[id]/score.tsx`. Each side
/// submits independently; if my side already validated, shows a waiting
/// state instead of the form. `DISPUTED` matches block submission entirely
/// (must contact the organizer) — matches the RN app exactly, **including**
/// its always-home/away (not swapped-for-away-submitters) score mapping,
/// which the Phase 5 research flagged as a possible upstream bug worth
/// re-verifying against the backend before shipping.
class TournamentScoreScreen extends ConsumerStatefulWidget {
  const TournamentScoreScreen({super.key, required this.tournamentId});

  final String tournamentId;

  @override
  ConsumerState<TournamentScoreScreen> createState() => _TournamentScoreScreenState();
}

class _TournamentScoreScreenState extends ConsumerState<TournamentScoreScreen> {
  final Map<String, TextEditingController> _myScores = {};
  final Map<String, TextEditingController> _opponentScores = {};

  Future<void> _submit(String matchId) async {
    final myScore = int.tryParse(_myScores[matchId]?.text ?? '');
    final opponentScore = int.tryParse(_opponentScores[matchId]?.text ?? '');
    if (myScore == null || myScore < 0 || opponentScore == null || opponentScore < 0) return;

    await ref.read(tournamentsApiProvider).recordMatchScore(widget.tournamentId, matchId, myScore, opponentScore);
    ref.invalidate(tournamentDetailProvider(widget.tournamentId));
  }

  @override
  Widget build(BuildContext context) {
    final tournamentAsync = ref.watch(tournamentDetailProvider(widget.tournamentId));
    final myId = ref.watch(authControllerProvider).user?.id;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'SAISIR UN SCORE', showBack: true, onBack: () => context.pop()),
      body: tournamentAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(child: Text('Impossible de charger le tournoi.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
        data: (tournament) {
          final matches = (tournament['matches'] as List? ?? []).cast<Map<String, dynamic>>();
          final myMatches = matches.where((m) {
            final isMine = m['homeParticipant']?['id'] == myId || m['awayParticipant']?['id'] == myId;
            return isMine && (m['status'] == 'SCHEDULED' || m['status'] == 'DISPUTED');
          }).toList();

          if (myMatches.isEmpty) {
            return Center(
              child: Text('Aucun match à valider pour le moment.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
            );
          }

          return ListView(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            children: [
              for (final match in myMatches) ...[
                _MatchScoreCard(
                  match: match,
                  isHome: match['homeParticipant']?['id'] == myId,
                  myScoreController: _myScores.putIfAbsent(match['id'] as String, () => TextEditingController()),
                  opponentScoreController: _opponentScores.putIfAbsent(match['id'] as String, () => TextEditingController()),
                  onSubmit: () => _submit(match['id'] as String),
                ),
                const SizedBox(height: KineticSpacing.md),
              ],
            ],
          );
        },
      ),
    );
  }
}

class _MatchScoreCard extends StatelessWidget {
  const _MatchScoreCard({
    required this.match,
    required this.isHome,
    required this.myScoreController,
    required this.opponentScoreController,
    required this.onSubmit,
  });

  final Map<String, dynamic> match;
  final bool isHome;
  final TextEditingController myScoreController;
  final TextEditingController opponentScoreController;
  final VoidCallback onSubmit;

  @override
  Widget build(BuildContext context) {
    final opponent = isHome ? match['awayParticipant'] : match['homeParticipant'];
    final alreadyValidated = isHome ? match['validatedByHome'] == true : match['validatedByAway'] == true;
    final isDisputed = match['status'] == 'DISPUTED';

    return PPCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text('Contre ${opponent?['name'] ?? 'adversaire'}', style: AppTheme.textStyle(KineticTypographyVariant.title)),
          const SizedBox(height: KineticSpacing.sm),
          if (isDisputed)
            Text(
              '⚠ Désaccord sur le score — contacte l\'organisateur.',
              style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error),
            )
          else if (alreadyValidated)
            Text(
              "En attente de validation de l'adversaire…",
              style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
            )
          else ...[
            Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: myScoreController,
                    keyboardType: TextInputType.number,
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                    decoration: const InputDecoration(labelText: 'Mon score'),
                  ),
                ),
                const SizedBox(width: KineticSpacing.md),
                Expanded(
                  child: TextField(
                    controller: opponentScoreController,
                    keyboardType: TextInputType.number,
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                    decoration: const InputDecoration(labelText: 'Score adversaire'),
                  ),
                ),
              ],
            ),
            const SizedBox(height: KineticSpacing.md),
            PPButton(title: 'Valider', onPressed: onSubmit),
          ],
        ],
      ),
    );
  }
}
