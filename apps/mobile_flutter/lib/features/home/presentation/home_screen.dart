import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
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
  final upcoming = bookings.where((b) {
    if (b['status'] != 'CONFIRMED') return false;
    final startAt = DateTime.tryParse(b['slot']?['startAt'] as String? ?? '');
    return startAt != null && startAt.isAfter(now);
  }).toList()
    ..sort((a, b) => DateTime.parse(a['slot']['startAt'] as String)
        .compareTo(DateTime.parse(b['slot']['startAt'] as String)));
  return upcoming.isEmpty ? null : upcoming.first;
}

int _checkedInThisWeek(List<Map<String, dynamic>> bookings) {
  final now = DateTime.now();
  final startOfWeek = DateTime(now.year, now.month, now.day).subtract(Duration(days: (now.weekday - 1)));
  return bookings.where((b) {
    if (b['status'] != 'CHECKED_IN' || b['checkedInAt'] == null) return false;
    final checkedInAt = DateTime.tryParse(b['checkedInAt'] as String);
    return checkedInAt != null && !checkedInAt.isBefore(startOfWeek);
  }).length;
}

String _formatSlotTime(String iso) {
  final d = DateTime.parse(iso).toLocal();
  final now = DateTime.now();
  final tomorrow = now.add(const Duration(days: 1));
  bool sameDay(DateTime a, DateTime b) => a.year == b.year && a.month == b.month && a.day == b.day;
  final dayLabel = sameDay(d, now) ? "Aujourd'hui" : sameDay(d, tomorrow) ? 'Demain' : '${d.day}/${d.month}';
  final timeLabel = '${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';
  return '$dayLabel à $timeLabel';
}

/// Port of `apps/mobile/src/app/(tabs)/index.tsx`.
class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final walletAsync = ref.watch(walletProvider);
    final bookingsAsync = ref.watch(homeBookingsProvider);
    final badgesAsync = ref.watch(badgesProvider);

    final firstName = user?.firstName ?? user?.email.split('@').first ?? 'Sportif';
    final balance = walletAsync.valueOrNull?['balance'] ?? 0;
    final bookings = bookingsAsync.valueOrNull ?? const [];
    final allBadges = badgesAsync.valueOrNull ?? const [];
    final earnedBadges = allBadges.where((b) => b['earned'] == true).toList();
    final nextBooking = _nextBooking(bookings);
    final loading = bookingsAsync.isLoading;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'PULSEPASS'),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(walletProvider);
          ref.invalidate(homeBookingsProvider);
          ref.invalidate(badgesProvider);
        },
        child: ListView(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          children: [
            Text('${_greeting()}, $firstName', style: AppTheme.textStyle(KineticTypographyVariant.headline)),
            const SizedBox(height: KineticSpacing.xs),
            Text(
              _todayLabel(),
              style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
            ),
            const SizedBox(height: KineticSpacing.lg),
            Row(
              children: [
                Expanded(child: _StatCard(icon: Icons.paid, value: '$balance', label: 'Crédits')),
                const SizedBox(width: KineticSpacing.sm),
                Expanded(
                  child: _StatCard(
                    icon: Icons.fitness_center,
                    value: '${_checkedInThisWeek(bookings)}',
                    label: 'Séances / sem.',
                  ),
                ),
                const SizedBox(width: KineticSpacing.sm),
                Expanded(child: _StatCard(icon: Icons.military_tech, value: '${earnedBadges.length}', label: 'Badges')),
              ],
            ),
            const SizedBox(height: KineticSpacing.lg),
            Text('Prochaine séance', style: AppTheme.textStyle(KineticTypographyVariant.title)),
            const SizedBox(height: KineticSpacing.md),
            if (!loading)
              nextBooking != null
                  ? PPCard(
                      onTap: () => context.push('/access-pass/${nextBooking['id']}'),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Text(
                                _activityLabels[nextBooking['slot']['activityType']] ??
                                    nextBooking['slot']['activityType'] as String,
                                style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
                              ),
                              Text(
                                '${nextBooking['creditsDeducted']} CR',
                                style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant),
                              ),
                            ],
                          ),
                          Text(
                            nextBooking['slot']['facility']['name'] as String,
                            style: AppTheme.textStyle(KineticTypographyVariant.title),
                          ),
                          Text(
                            _formatSlotTime(nextBooking['slot']['startAt'] as String),
                            style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
                          ),
                          Text(
                            nextBooking['slot']['facility']['address'] as String,
                            style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                          ),
                          const SizedBox(height: KineticSpacing.xs),
                          Text(
                            'Voir le QR →',
                            style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.tertiary),
                          ),
                        ],
                      ),
                    )
                  : PPCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('Aucune séance prévue.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
                          Text('Explore les salles partenaires pour réserver ton prochain cours.', style: AppTheme.textStyle(KineticTypographyVariant.caption)),
                        ],
                      ),
                    ),
            if (earnedBadges.isNotEmpty) ...[
              const SizedBox(height: KineticSpacing.lg),
              Text('Dernier badge', style: AppTheme.textStyle(KineticTypographyVariant.title)),
              const SizedBox(height: KineticSpacing.md),
              PPCard(
                onTap: () => context.go('/pass'),
                child: Row(
                  children: [
                    Container(
                      width: 48,
                      height: 48,
                      decoration: BoxDecoration(
                        color: const Color(0xFF2A1500),
                        shape: BoxShape.circle,
                        border: Border.all(color: const Color(0xFFFFA500), width: 2),
                      ),
                      child: const Icon(Icons.military_tech, color: Color(0xFFFFA500)),
                    ),
                    const SizedBox(width: KineticSpacing.md),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            earnedBadges.first['name'] as String,
                            style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
                          ),
                          Text(
                            earnedBadges.first['description'] as String,
                            style: AppTheme.textStyle(KineticTypographyVariant.caption),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: KineticSpacing.lg),
            PPButton(title: 'Trouver une salle', onPressed: () => context.go('/explore')),
            const SizedBox(height: KineticSpacing.sm),
            PPButton(
              title: 'Recharger mes crédits',
              variant: PPButtonVariant.secondary,
              onPressed: () => context.push('/purchase-credits'),
            ),
          ],
        ),
      ),
    );
  }

  String _todayLabel() {
    const weekdays = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
    const months = [
      'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
      'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
    ];
    final now = DateTime.now();
    return '${weekdays[now.weekday - 1]} ${now.day} ${months[now.month - 1]}';
  }
}

class _StatCard extends StatelessWidget {
  const _StatCard({required this.icon, required this.value, required this.label});

  final IconData icon;
  final String value;
  final String label;

  @override
  Widget build(BuildContext context) {
    return PPCard(
      child: Column(
        children: [
          Icon(icon, size: 18, color: KineticColors.primary),
          const SizedBox(height: KineticSpacing.xs),
          Text(value, style: AppTheme.textStyle(KineticTypographyVariant.display, color: KineticColors.primary).copyWith(fontSize: 28)),
          Text(label, style: AppTheme.textStyle(KineticTypographyVariant.caption)),
        ],
      ),
    );
  }
}
