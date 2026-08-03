import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../explore/application/explore_providers.dart';
import '../../wallet/application/wallet_providers.dart';
import '../application/bookings_providers.dart';

/// Port of `apps/mobile/src/app/booking/[id].tsx`. Local reminder scheduling
/// (`scheduleBookingReminder`) is deferred to Phase 7 alongside
/// `flutter_local_notifications`.
class BookingConfirmScreen extends ConsumerStatefulWidget {
  const BookingConfirmScreen({
    super.key,
    required this.slotId,
    required this.facilityId,
  });

  final String slotId;
  final String facilityId;

  @override
  ConsumerState<BookingConfirmScreen> createState() =>
      _BookingConfirmScreenState();
}

class _BookingConfirmScreenState extends ConsumerState<BookingConfirmScreen> {
  static const _weekdays = [
    'Lundi',
    'Mardi',
    'Mercredi',
    'Jeudi',
    'Vendredi',
    'Samedi',
    'Dimanche',
  ];
  static const _months = [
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

  bool _buddyOpen = false;
  bool _isSubmitting = false;
  String? _error;
  Map<String, dynamic>? _booking;
  num _localBalance = 0;

  String _twoDigits(int value) => value.toString().padLeft(2, '0');

  String _formatDate(DateTime value) {
    final local = value.toLocal();
    return '${_weekdays[local.weekday - 1]} ${local.day} '
        '${_months[local.month - 1]} ${local.year}';
  }

  String _formatTime(DateTime value) {
    final local = value.toLocal();
    return '${_twoDigits(local.hour)}:${_twoDigits(local.minute)}';
  }

  Future<void> _confirm(Map<String, dynamic> slot) async {
    setState(() {
      _error = null;
      _isSubmitting = true;
    });
    try {
      final booking = await ref
          .read(bookingsApiProvider)
          .createBooking(widget.slotId);
      if (_buddyOpen) {
        ref
            .read(bookingsApiProvider)
            .openBuddySession(booking['id'] as String)
            .catchError((_) {});
      }
      setState(() {
        _booking = booking;
        _localBalance -= slot['creditCost'] as num;
      });
      ref.invalidate(walletBalanceProvider);
      ref.invalidate(transactionsProvider);
      ref.invalidate(myBookingsProvider);
      ref.invalidate(facilitySlotsProvider(widget.facilityId));
      ref.invalidate(facilityDetailProvider(widget.facilityId));
      ref.invalidate(facilitiesProvider);
    } catch (error) {
      setState(
        () => _error = error is ApiException
            ? error.message
            : 'Impossible de confirmer la réservation.',
      );
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final slotAsync = ref.watch(slotProvider(widget.facilityId, widget.slotId));
    final walletAsync = ref.watch(walletBalanceProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'RÉSERVATION',
        showBack: true,
        onBack: () => context.pop(),
      ),
      body: slotAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Créneau indisponible.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (slot) {
          final start = DateTime.parse(slot['startAt'] as String);
          final end = DateTime.parse(slot['endAt'] as String);
          final serverBalance =
              walletAsync.valueOrNull?['balance'] as num? ?? 0;
          if (_localBalance == 0 && _booking == null) {
            _localBalance = serverBalance;
          }

          if (_booking != null) return _buildSuccess(_booking!, slot);

          final hasEnoughCredits = serverBalance >= (slot['creditCost'] as num);

          return Padding(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                PPCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        slot['activityType'] as String,
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.label,
                          color: KineticColors.primary,
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        _formatDate(start),
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.body,
                        ),
                      ),
                      const SizedBox(height: KineticSpacing.xs),
                      Text(
                        '${_formatTime(start)}  —  ${_formatTime(end)}',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.title,
                        ),
                      ),
                      Text(
                        '${slot['currentBookings']}/${slot['capacity']} places',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.caption,
                          color: KineticColors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: KineticSpacing.md),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Solde actuel',
                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                    ),
                    Text(
                      '$serverBalance CR',
                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                    ),
                  ],
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Coût',
                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                    ),
                    Text(
                      '${slot['creditCost']} CR',
                      style: AppTheme.textStyle(
                        KineticTypographyVariant.body,
                        color: KineticColors.primary,
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: KineticSpacing.md),
                SwitchListTile(
                  value: _buddyOpen,
                  onChanged: (v) => setState(() => _buddyOpen = v),
                  activeThumbColor: KineticColors.primary,
                  contentPadding: EdgeInsets.zero,
                  title: Text(
                    'Rechercher un buddy',
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                  ),
                  subtitle: Text(
                    'Visible par d\'autres membres sur ce créneau',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.caption,
                      color: KineticColors.onSurfaceVariant,
                    ),
                  ),
                ),
                if (!hasEnoughCredits) ...[
                  const SizedBox(height: KineticSpacing.sm),
                  Text(
                    'Crédits insuffisants. Rechargez votre wallet pour réserver.',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.body,
                      color: KineticColors.error,
                    ),
                  ),
                ],
                if (_error != null) ...[
                  const SizedBox(height: KineticSpacing.sm),
                  Text(
                    _error!,
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.body,
                      color: KineticColors.error,
                    ),
                  ),
                ],
                const Spacer(),
                PPButton(
                  title: 'Confirmer la réservation',
                  loading: _isSubmitting,
                  onPressed: hasEnoughCredits ? () => _confirm(slot) : null,
                ),
                const SizedBox(height: KineticSpacing.sm),
                PPButton(
                  title: 'Annuler',
                  variant: PPButtonVariant.ghost,
                  onPressed: () => context.pop(),
                ),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _buildSuccess(
    Map<String, dynamic> booking,
    Map<String, dynamic> slot,
  ) {
    final start = DateTime.parse(slot['startAt'] as String);
    final end = DateTime.parse(slot['endAt'] as String);
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.check_circle,
              size: 64,
              color: KineticColors.success,
            ),
            const SizedBox(height: KineticSpacing.md),
            Text(
              'Réservation confirmée !',
              style: AppTheme.textStyle(KineticTypographyVariant.title),
            ),
            const SizedBox(height: KineticSpacing.sm),
            PPCard(
              child: Column(
                children: [
                  Text(
                    _formatDate(start),
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                  ),
                  const SizedBox(height: KineticSpacing.xs),
                  Text(
                    '${_formatTime(start)}  —  ${_formatTime(end)}',
                    style: AppTheme.textStyle(KineticTypographyVariant.title),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  Text(
                    '${booking['creditsDeducted']} CR déduits',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.caption,
                      color: KineticColors.onSurfaceVariant,
                    ),
                  ),
                  Text(
                    'Solde restant : $_localBalance CR',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.caption,
                      color: KineticColors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: KineticSpacing.lg),
            PPButton(
              title: "Afficher mon pass d'accès",
              onPressed: () =>
                  context.pushReplacement('/access-pass/${booking['id']}'),
            ),
            const SizedBox(height: KineticSpacing.sm),
            PPButton(
              title: "Retour à l'accueil",
              variant: PPButtonVariant.secondary,
              onPressed: () => context.go('/home'),
            ),
          ],
        ),
      ),
    );
  }
}
