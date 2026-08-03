import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/adaptive_confirm_dialog.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../wallet/application/wallet_providers.dart';
import '../application/bookings_providers.dart';

const _statusMeta = {
  'CONFIRMED': (label: 'À venir', color: KineticColors.primary),
  'CHECKED_IN': (label: 'Effectuée', color: KineticColors.success),
  'CANCELLED': (label: 'Annulée', color: KineticColors.onSurfaceVariant),
  'NO_SHOW': (label: 'Absent', color: KineticColors.error),
  'PENDING': (label: 'En attente', color: KineticColors.onSurfaceVariant),
};

const _weekdays = [
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
  'Dimanche',
];
const _months = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

String _formatDate(DateTime value) {
  final local = value.toLocal();
  return '${_weekdays[local.weekday - 1]} ${local.day} '
      '${_months[local.month - 1]} ${local.year}';
}

String _formatTime(DateTime value) {
  final local = value.toLocal();
  return '${local.hour.toString().padLeft(2, '0')}:'
      '${local.minute.toString().padLeft(2, '0')}';
}

/// Port of `apps/mobile/src/app/my-bookings.tsx` (sectioned upcoming/past,
/// cancel with wallet-refund optimistic update).
class MyBookingsScreen extends ConsumerStatefulWidget {
  const MyBookingsScreen({super.key, this.showBack = true});

  final bool showBack;

  @override
  ConsumerState<MyBookingsScreen> createState() => _MyBookingsScreenState();
}

class _MyBookingsScreenState extends ConsumerState<MyBookingsScreen> {
  String? _cancellingId;

  Future<void> _cancel(Map<String, dynamic> booking) async {
    final confirmed = await showAdaptiveConfirmDialog(
      context,
      title: 'Annuler cette réservation ?',
      message: '${booking['creditsDeducted']} crédits seront remboursés.',
      confirmLabel: 'Oui, annuler',
      cancelLabel: 'Non',
    );
    if (!confirmed) return;

    setState(() => _cancellingId = booking['id'] as String);
    try {
      await ref
          .read(bookingsApiProvider)
          .cancelBooking(booking['id'] as String);
      ref.invalidate(myBookingsProvider);
      ref.invalidate(walletBalanceProvider);
    } finally {
      if (mounted) setState(() => _cancellingId = null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bookingsAsync = ref.watch(myBookingsProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'MES RÉSERVATIONS',
        showBack: widget.showBack,
        onBack: widget.showBack ? () => context.pop() : null,
      ),
      body: bookingsAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Impossible de charger tes réservations.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (bookings) {
          final now = DateTime.now();
          final upcoming = bookings.where((b) {
            final startAt = DateTime.tryParse(
              b['slot']?['startAt'] as String? ?? '',
            );
            return b['status'] == 'CONFIRMED' &&
                startAt != null &&
                startAt.isAfter(now);
          }).toList();
          final past = bookings.where((b) => !upcoming.contains(b)).toList();

          if (bookings.isEmpty) {
            return Center(
              child: Text(
                'Aucune réservation.',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.body,
                  color: KineticColors.onSurfaceVariant,
                ),
              ),
            );
          }

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(myBookingsProvider),
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                if (upcoming.isNotEmpty) ...[
                  Text(
                    'À VENIR',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.label,
                      color: KineticColors.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  for (final b in upcoming) ...[
                    _BookingCard(
                      booking: b,
                      cancelling: _cancellingId == b['id'],
                      onCancel: () => _cancel(b),
                    ),
                    const SizedBox(height: KineticSpacing.sm),
                  ],
                  const SizedBox(height: KineticSpacing.lg),
                ],
                if (past.isNotEmpty) ...[
                  Text(
                    'HISTORIQUE',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.label,
                      color: KineticColors.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  for (final b in past) ...[
                    _BookingCard(booking: b, cancelling: false, onCancel: null),
                    const SizedBox(height: KineticSpacing.sm),
                  ],
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}

class _BookingCard extends StatelessWidget {
  const _BookingCard({
    required this.booking,
    required this.cancelling,
    required this.onCancel,
  });

  final Map<String, dynamic> booking;
  final bool cancelling;
  final VoidCallback? onCancel;

  @override
  Widget build(BuildContext context) {
    final slot = booking['slot'] as Map<String, dynamic>;
    final facility = slot['facility'] as Map<String, dynamic>;
    final meta = _statusMeta[booking['status']];
    final start = DateTime.parse(slot['startAt'] as String);
    final end = DateTime.parse(slot['endAt'] as String);

    return PPCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Expanded(
                child: Text(
                  facility['name'] as String,
                  style: AppTheme.textStyle(KineticTypographyVariant.title),
                ),
              ),
              Text(
                meta?.label ?? booking['status'] as String,
                style: AppTheme.textStyle(
                  KineticTypographyVariant.label,
                  color: meta?.color ?? KineticColors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: KineticSpacing.sm),
          Row(
            children: [
              const Icon(
                Icons.calendar_today_outlined,
                size: 17,
                color: KineticColors.onSurfaceVariant,
              ),
              const SizedBox(width: KineticSpacing.sm),
              Text(
                _formatDate(start),
                style: AppTheme.textStyle(
                  KineticTypographyVariant.body,
                  color: KineticColors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: KineticSpacing.xs),
          Row(
            children: [
              const Icon(
                Icons.schedule_outlined,
                size: 17,
                color: KineticColors.onSurfaceVariant,
              ),
              const SizedBox(width: KineticSpacing.sm),
              Text(
                '${_formatTime(start)}  —  ${_formatTime(end)}',
                style: AppTheme.textStyle(KineticTypographyVariant.body),
              ),
            ],
          ),
          const SizedBox(height: KineticSpacing.xs),
          Text(
            '${slot['activityType']} · ${booking['creditsDeducted']} CR',
            style: AppTheme.textStyle(
              KineticTypographyVariant.caption,
              color: KineticColors.onSurfaceVariant,
            ),
          ),
          if (onCancel != null) ...[
            const SizedBox(height: KineticSpacing.sm),
            TextButton(
              onPressed: cancelling ? null : onCancel,
              child: Text(cancelling ? 'Annulation...' : 'Annuler'),
            ),
          ],
        ],
      ),
    );
  }
}
