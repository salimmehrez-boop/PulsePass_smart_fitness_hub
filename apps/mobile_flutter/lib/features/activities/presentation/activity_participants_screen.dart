import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/activity_detail_providers.dart';
import '../domain/activity_types.dart';

const _statusColors = {
  'INVITED': Color(0xFFFFBB00),
  'ACCEPTED': KineticColors.success,
  'JOINED': KineticColors.success,
  'DECLINED': KineticColors.error,
};

/// Port of `apps/mobile/src/app/activities/[id]/participants.tsx`.
class ActivityParticipantsScreen extends ConsumerWidget {
  const ActivityParticipantsScreen({super.key, required this.activityId});

  final String activityId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activityAsync = ref.watch(activityProvider(activityId));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'PARTICIPANTS', showBack: true, onBack: () => context.pop()),
      body: activityAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text('Impossible de charger les participants.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (activity) {
          final participants = (activity['participants'] as List)
              .cast<Map<String, dynamic>>()
              .where((p) => p['status'] != 'REMOVED')
              .toList();
          final accepted = participants.where((p) => p['status'] == 'ACCEPTED' || p['status'] == 'JOINED').length;
          final invited = participants.where((p) => p['status'] == 'INVITED').length;
          final declined = participants.where((p) => p['status'] == 'DECLINED').length;

          Future<void> reload() async => ref.invalidate(activityProvider(activityId));

          return RefreshIndicator(
            onRefresh: reload,
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                Row(
                  children: [
                    Expanded(child: _CountChip(label: 'Confirmés', count: accepted, color: KineticColors.success)),
                    const SizedBox(width: KineticSpacing.sm),
                    Expanded(child: _CountChip(label: 'En attente', count: invited, color: const Color(0xFFFFBB00))),
                    const SizedBox(width: KineticSpacing.sm),
                    Expanded(child: _CountChip(label: 'Déclinés', count: declined, color: KineticColors.error)),
                  ],
                ),
                const SizedBox(height: KineticSpacing.lg),
                for (final p in participants) ...[
                  PPCard(
                    child: Row(
                      children: [
                        CircleAvatar(
                          backgroundColor: KineticColors.surfaceContainerHigh,
                          child: Text(
                            (p['user']['firstName'] as String? ?? '?').substring(0, 1).toUpperCase(),
                            style: AppTheme.textStyle(KineticTypographyVariant.title, color: KineticColors.primary),
                          ),
                        ),
                        const SizedBox(width: KineticSpacing.md),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                '${p['user']['firstName'] ?? ''} ${p['user']['lastName'] ?? ''}'.trim(),
                                style: AppTheme.textStyle(KineticTypographyVariant.body),
                              ),
                              Text(
                                participantStatusLabels[p['status']] ?? p['status'] as String,
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.caption,
                                  color: _statusColors[p['status']] ?? KineticColors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                        ),
                        if (p['status'] == 'INVITED')
                          IconButton(
                            icon: const Icon(Icons.check_circle, color: KineticColors.success),
                            tooltip: 'Approuver',
                            onPressed: () async {
                              await ref.read(activityDetailApiProvider).approveParticipant(activityId, p['id'] as String);
                              reload();
                            },
                          )
                        else if (p['status'] == 'ACCEPTED' || p['status'] == 'JOINED')
                          IconButton(
                            icon: const Icon(Icons.person_remove, color: KineticColors.error),
                            tooltip: 'Retirer',
                            onPressed: () => _confirmRemove(context, ref, p),
                          ),
                      ],
                    ),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  Future<void> _confirmRemove(BuildContext context, WidgetRef ref, Map<String, dynamic> participant) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: KineticColors.surfaceContainer,
        title: const Text('Retirer ce participant ?', style: TextStyle(color: KineticColors.onSurface)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Retirer')),
        ],
      ),
    );
    if (confirmed == true) {
      await ref.read(activityDetailApiProvider).removeParticipant(
            activityId,
            participant['id'] as String,
            participant['user']['id'] as String,
          );
      ref.invalidate(activityProvider(activityId));
    }
  }
}

class _CountChip extends StatelessWidget {
  const _CountChip({required this.label, required this.count, required this.color});

  final String label;
  final int count;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return PPCard(
      child: Column(
        children: [
          Text('$count', style: AppTheme.textStyle(KineticTypographyVariant.headline, color: color)),
          Text(label, style: AppTheme.textStyle(KineticTypographyVariant.caption)),
        ],
      ),
    );
  }
}
