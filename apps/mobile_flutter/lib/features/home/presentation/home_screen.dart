import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
import '../../wearables/application/wearables_providers.dart';
import '../application/home_providers.dart';

const _activityLabels = {
  'YOGA': 'Yoga',
  'PADEL': 'Padel',
  'SWIMMING': 'Natation',
  'CROSSFIT': 'CrossFit',
  'RUNNING': 'Running',
  'PILATES': 'Pilates',
  'MUSCULATION': 'Musculation',
  'BOXING': 'Boxe',
  'DANCE': 'Danse',
};

String _greeting() {
  final h = DateTime.now().hour;
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}

Map<String, dynamic>? _nextBooking(List<Map<String, dynamic>> bookings) {
  final now = DateTime.now();
  final upcoming =
      bookings.where((b) {
        if (b['status'] != 'CONFIRMED') return false;
        final startAt = DateTime.tryParse(
          b['slot']?['startAt'] as String? ?? '',
        );
        return startAt != null && startAt.isAfter(now);
      }).toList()..sort(
        (a, b) => DateTime.parse(
          a['slot']['startAt'] as String,
        ).compareTo(DateTime.parse(b['slot']['startAt'] as String)),
      );
  return upcoming.isEmpty ? null : upcoming.first;
}

String _formatSlotTime(String iso) {
  final d = DateTime.parse(iso).toLocal();
  final now = DateTime.now();
  final tomorrow = now.add(const Duration(days: 1));
  bool sameDay(DateTime a, DateTime b) =>
      a.year == b.year && a.month == b.month && a.day == b.day;
  final dayLabel = sameDay(d, now)
      ? "Aujourd'hui"
      : sameDay(d, tomorrow)
      ? 'Demain'
      : '${d.day}/${d.month}';
  final timeLabel =
      '${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';
  return '$dayLabel à $timeLabel';
}

({int sessions, int trend}) _monthlyActivity(
  List<Map<String, dynamic>> bookings,
) {
  final now = DateTime.now();
  final previousMonth = DateTime(now.year, now.month - 1);

  int countFor(int year, int month) => bookings.where((booking) {
    if (booking['status'] != 'CHECKED_IN') return false;
    final date = DateTime.tryParse(
      booking['checkedInAt'] as String? ??
          booking['slot']?['startAt'] as String? ??
          '',
    )?.toLocal();
    return date?.year == year && date?.month == month;
  }).length;

  final current = countFor(now.year, now.month);
  final previous = countFor(previousMonth.year, previousMonth.month);
  final trend = previous == 0
      ? (current > 0 ? 100 : 0)
      : (((current - previous) / previous) * 100).round();
  return (sessions: current, trend: trend);
}

/// Port of `apps/mobile/src/app/(tabs)/index.tsx`.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final walletAsync = ref.watch(walletProvider);
    final bookingsAsync = ref.watch(homeBookingsProvider);
    final wearablesAsync = ref.watch(connectedWearablesProvider);

    final firstName =
        user?.firstName ?? user?.email.split('@').first ?? 'Sportif';
    final balance = walletAsync.valueOrNull?['balance'] ?? 0;
    final bookings = bookingsAsync.valueOrNull ?? const [];
    final nextBooking = _nextBooking(bookings);
    final activity = _monthlyActivity(bookings);
    final appleWatchConnected =
        wearablesAsync.valueOrNull?.any(
          (item) =>
              item['provider'] == 'APPLE_HEALTH' && item['connected'] == true,
        ) ??
        false;
    final loading = bookingsAsync.isLoading;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'PULSEPASS'),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(walletProvider);
          ref.invalidate(homeBookingsProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          children: [
            Text(
              '${_greeting()}, $firstName',
              style: AppTheme.textStyle(KineticTypographyVariant.headline),
            ),
            const SizedBox(height: KineticSpacing.xs),
            Text(
              _todayLabel(),
              style: AppTheme.textStyle(
                KineticTypographyVariant.caption,
                color: KineticColors.onSurfaceVariant,
              ),
            ),
            const SizedBox(height: KineticSpacing.lg),
            PPCard(
              child: Row(
                children: [
                  const Icon(
                    Icons.account_balance_wallet,
                    color: KineticColors.primary,
                  ),
                  const SizedBox(width: KineticSpacing.md),
                  Expanded(
                    child: Text(
                      'Crédits disponibles',
                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                    ),
                  ),
                  Text(
                    '$balance CR',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.title,
                      color: KineticColors.primary,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: KineticSpacing.lg),
            Text(
              'Prochaine séance',
              style: AppTheme.textStyle(KineticTypographyVariant.title),
            ),
            const SizedBox(height: KineticSpacing.md),
            if (!loading)
              nextBooking != null
                  ? PPCard(
                      onTap: () =>
                          context.push('/access-pass/${nextBooking['id']}'),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                _activityLabels[nextBooking['slot']['activityType']] ??
                                    nextBooking['slot']['activityType']
                                        as String,
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.label,
                                  color: KineticColors.primary,
                                ),
                              ),
                              Text(
                                '${nextBooking['creditsDeducted']} CR',
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.label,
                                  color: KineticColors.onSurfaceVariant,
                                ),
                              ),
                            ],
                          ),
                          Text(
                            nextBooking['slot']['facility']['name'] as String,
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.title,
                            ),
                          ),
                          Text(
                            _formatSlotTime(
                              nextBooking['slot']['startAt'] as String,
                            ),
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.body,
                              color: KineticColors.onSurfaceVariant,
                            ),
                          ),
                          Text(
                            nextBooking['slot']['facility']['address']
                                as String,
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                              color: KineticColors.onSurfaceVariant,
                            ),
                          ),
                          const SizedBox(height: KineticSpacing.xs),
                          Text(
                            'Voir le QR →',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.label,
                              color: KineticColors.tertiary,
                            ),
                          ),
                        ],
                      ),
                    )
                  : PPCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            'Aucune séance prévue.',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.body,
                              color: KineticColors.onSurfaceVariant,
                            ),
                          ),
                          Text(
                            'Explore les salles partenaires pour réserver ton prochain cours.',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                            ),
                          ),
                        ],
                      ),
                    ),
            const SizedBox(height: KineticSpacing.lg),
            PPButton(
              title: 'Trouver une salle',
              onPressed: () => context.go('/explore'),
            ),
            const SizedBox(height: KineticSpacing.sm),
            PPButton(
              title: 'Recharger mes crédits',
              variant: PPButtonVariant.secondary,
              onPressed: () => context.push('/purchase-credits'),
            ),
            const SizedBox(height: KineticSpacing.lg),
            PPCard(
              onTap: () => context.push('/wearables'),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      const Icon(Icons.watch, color: KineticColors.primary),
                      const SizedBox(width: KineticSpacing.sm),
                      Expanded(
                        child: Text(
                          'Activité',
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.title,
                          ),
                        ),
                      ),
                      Text(
                        appleWatchConnected
                            ? 'Apple Watch connectée'
                            : 'Apple Watch disponible',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.caption,
                          color: KineticColors.onSurfaceVariant,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: KineticSpacing.md),
                  Row(
                    children: [
                      Expanded(
                        child: _ActivityMetric(
                          value: '${activity.sessions}',
                          label: 'séances ce mois',
                        ),
                      ),
                      Expanded(
                        child: _ActivityMetric(
                          value:
                              '${activity.trend > 0 ? '+' : ''}${activity.trend}%',
                          label: 'vs mois dernier',
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  String _todayLabel() {
    const weekdays = [
      'lundi',
      'mardi',
      'mercredi',
      'jeudi',
      'vendredi',
      'samedi',
      'dimanche',
    ];
    const months = [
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
    final now = DateTime.now();
    return '${weekdays[now.weekday - 1]} ${now.day} ${months[now.month - 1]}';
  }
}

class _ActivityMetric extends StatelessWidget {
  const _ActivityMetric({required this.value, required this.label});
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          value,
          style: AppTheme.textStyle(
            KineticTypographyVariant.title,
            color: KineticColors.primary,
          ),
        ),
        Text(
          label,
          style: AppTheme.textStyle(KineticTypographyVariant.caption),
        ),
      ],
    );
  }
}
