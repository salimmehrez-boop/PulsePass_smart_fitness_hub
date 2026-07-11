import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/bookings_providers.dart';

/// Port of `apps/mobile/src/app/my-tickets.tsx` (`/users/me/tickets`).
class MyTicketsScreen extends ConsumerWidget {
  const MyTicketsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final ticketsAsync = ref.watch(myTicketsProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'MES TICKETS', showBack: true, onBack: () => context.pop()),
      body: ticketsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(child: Text('Impossible de charger tes tickets.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
        data: (tickets) {
          if (tickets.isEmpty) {
            return Center(child: Text('Aucun ticket.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)));
          }
          final upcoming = tickets.where((t) => t['isPast'] != true).toList();
          final past = tickets.where((t) => t['isPast'] == true).toList();

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(myTicketsProvider),
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                if (upcoming.isNotEmpty) ...[
                  Text('À VENIR', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
                  const SizedBox(height: KineticSpacing.sm),
                  for (final t in upcoming) ...[_TicketCard(ticket: t), const SizedBox(height: KineticSpacing.sm)],
                  const SizedBox(height: KineticSpacing.lg),
                ],
                if (past.isNotEmpty) ...[
                  Text('PASSÉS', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
                  const SizedBox(height: KineticSpacing.sm),
                  for (final t in past) ...[_TicketCard(ticket: t), const SizedBox(height: KineticSpacing.sm)],
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}

class _TicketCard extends StatelessWidget {
  const _TicketCard({required this.ticket});

  final Map<String, dynamic> ticket;

  @override
  Widget build(BuildContext context) {
    final event = ticket['event'] as Map<String, dynamic>;
    final isPast = ticket['isPast'] == true;
    final checkedIn = ticket['status'] == 'CHECKED_IN' || ticket['checkedInAt'] != null;
    final statusLabel = checkedIn ? 'CHECK-IN EFFECTUÉ' : (isPast ? 'PASSÉ' : 'CONFIRMÉ');
    final statusColor = checkedIn ? KineticColors.success : (isPast ? KineticColors.onSurfaceVariant : KineticColors.primary);

    return PPCard(
      onTap: isPast ? null : () => context.push('/events/${event['id']}/pass'),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(statusLabel, style: AppTheme.textStyle(KineticTypographyVariant.label, color: statusColor)),
              const Spacer(),
              if (ticket['bibNumber'] != null)
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(color: KineticColors.surfaceContainerHigh, borderRadius: BorderRadius.circular(KineticRadius.full)),
                  child: Text('#${ticket['bibNumber']}', style: AppTheme.textStyle(KineticTypographyVariant.label).copyWith(fontSize: 11)),
                ),
            ],
          ),
          const SizedBox(height: 4),
          Text(event['title'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
          Text(event['startAt'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
          Text(event['address'] as String, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
          if (ticket['waveGroup'] != null)
            Text('Vague ${ticket['waveGroup']}', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
          if (!isPast) ...[
            const SizedBox(height: KineticSpacing.xs),
            Text('VOIR LE QR PASS', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary).copyWith(fontSize: 11)),
          ],
        ],
      ),
    );
  }
}
