import 'package:collection/collection.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/adaptive_confirm_dialog.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
import '../application/activity_detail_providers.dart';
import '../domain/activity_types.dart';

/// Port of `apps/mobile/src/app/activities/[id]/index.tsx`.
class ActivityDetailScreen extends ConsumerWidget {
  const ActivityDetailScreen({super.key, required this.activityId});

  final String activityId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activityAsync = ref.watch(activityProvider(activityId));
    final me = ref.watch(authControllerProvider).user;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'ACTIVITÉ',
        showBack: true,
        onBack: () => context.pop(),
        rightIcon: Icons.share,
        onRightAction: () => Share.share('pulsepass://activities/$activityId'),
      ),
      body: activityAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text('Impossible de charger cette activité.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (activity) {
          final participants = (activity['participants'] as List).cast<Map<String, dynamic>>();
          final organizerId = activity['organizerId'] as String;
          final isOrganizer = organizerId == me?.id;
          final myParticipation = participants.where((p) => p['user']['id'] == me?.id).firstOrNull;
          final myStatus = myParticipation?['status'] as String?;
          final status = activity['status'] as String;
          final isActive = status == 'OPEN' || status == 'FULL';
          final accepted = participants.where((p) => p['status'] == 'ACCEPTED' || p['status'] == 'JOINED').length;
          final type = activity['activityType'] as String;
          final visibility = activity['visibility'] as String;

          Future<void> reload() async => ref.invalidate(activityProvider(activityId));

          return RefreshIndicator(
            onRefresh: reload,
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                Row(
                  children: [
                    Icon(activityTypeIcons[type] ?? Icons.sports, color: KineticColors.primary),
                    const SizedBox(width: KineticSpacing.sm),
                    Text(
                      activity['customActivityLabel'] as String? ?? activityTypeLabels[type] ?? type,
                      style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
                    ),
                  ],
                ),
                const SizedBox(height: KineticSpacing.sm),
                Text(activity['title'] as String, style: AppTheme.textStyle(KineticTypographyVariant.headline)),
                if (activity['description'] != null) ...[
                  const SizedBox(height: KineticSpacing.xs),
                  Text(activity['description'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body)),
                ],
                const SizedBox(height: KineticSpacing.md),
                PPCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      _InfoRow(icon: Icons.calendar_today, text: activity['startAt'] as String),
                      if (activity['address'] != null) _InfoRow(icon: Icons.place, text: activity['address'] as String),
                      _InfoRow(icon: Icons.group, text: '$accepted / ${activity['maxParticipants'] ?? '∞'} participants'),
                      _InfoRow(icon: Icons.visibility, text: activityVisibilityLabels[visibility] ?? visibility),
                    ],
                  ),
                ),
                const SizedBox(height: KineticSpacing.lg),
                if (myStatus == 'INVITED') ...[
                  Row(
                    children: [
                      Expanded(
                        child: PPButton(
                          title: "J'y vais !",
                          onPressed: () async {
                            await ref.read(activityDetailApiProvider).respond(activityId, accept: true);
                            reload();
                          },
                        ),
                      ),
                      const SizedBox(width: KineticSpacing.sm),
                      Expanded(
                        child: PPButton(
                          title: 'Je ne peux pas',
                          variant: PPButtonVariant.secondary,
                          onPressed: () async {
                            await ref.read(activityDetailApiProvider).respond(activityId, accept: false);
                            reload();
                          },
                        ),
                      ),
                    ],
                  ),
                ] else if (myParticipation == null && !isOrganizer && isActive && visibility != 'PRIVATE') ...[
                  PPButton(
                    title: visibility == 'PUBLIC' ? "Rejoindre l'activité" : 'Demander à rejoindre',
                    onPressed: () async {
                      await ref.read(activityDetailApiProvider).join(activityId);
                      reload();
                    },
                  ),
                ],
                if (isOrganizer && isActive) ...[
                  const SizedBox(height: KineticSpacing.sm),
                  PPButton(
                    title: 'Gérer les participants',
                    variant: PPButtonVariant.secondary,
                    onPressed: () => context.push('/activities/$activityId/participants'),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  PPButton(
                    title: "Inviter des amis",
                    variant: PPButtonVariant.ghost,
                    onPressed: () => context.push('/buddy-connections'),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  PPButton(
                    title: "Annuler l'activité",
                    variant: PPButtonVariant.danger,
                    onPressed: () => _confirmCancel(context, ref),
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  Future<void> _confirmCancel(BuildContext context, WidgetRef ref) async {
    final confirmed = await showAdaptiveConfirmDialog(
      context,
      title: "Annuler l'activité ?",
      message: 'Les participants seront notifiés.',
      confirmLabel: 'Oui, annuler',
      cancelLabel: 'Non',
    );
    if (confirmed) {
      await ref.read(activityDetailApiProvider).cancel(activityId);
      if (context.mounted) context.pop();
    }
  }
}

class _InfoRow extends StatelessWidget {
  const _InfoRow({required this.icon, required this.text});

  final IconData icon;
  final String text;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        children: [
          Icon(icon, size: 16, color: KineticColors.onSurfaceVariant),
          const SizedBox(width: 8),
          Expanded(
            child: Text(text, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
          ),
        ],
      ),
    );
  }
}
