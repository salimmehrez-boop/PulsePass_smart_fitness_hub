import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/bookings_providers.dart';

/// Port of `apps/mobile/src/app/facility/[id].tsx`. No map, no filters —
/// the RN screen itself has neither (unfiltered slot list, `lat`/`lng`/
/// `geofencingRadius` are unused here, consumed elsewhere for geofencing).
class FacilityDetailScreen extends ConsumerWidget {
  const FacilityDetailScreen({super.key, required this.facilityId});

  final String facilityId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final facilityAsync = ref.watch(facilityDetailProvider(facilityId));
    final slotsAsync = ref.watch(facilitySlotsProvider(facilityId));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'SALLE',
        showBack: true,
        onBack: () => context.pop(),
      ),
      body: facilityAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Impossible de charger cette salle.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (facility) {
          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(facilityDetailProvider(facilityId));
              ref.invalidate(facilitySlotsProvider(facilityId));
            },
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                Text(
                  facility['name'] as String,
                  style: AppTheme.textStyle(KineticTypographyVariant.headline),
                ),
                const SizedBox(height: 4),
                Text(
                  facility['address'] as String,
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.body,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: KineticSpacing.sm),
                Row(
                  children: [
                    Text(
                      '★ ${facility['rating']} (${facility['reviewCount']} avis)',
                      style: AppTheme.textStyle(
                        KineticTypographyVariant.caption,
                        color: KineticColors.success,
                      ),
                    ),
                    const SizedBox(width: KineticSpacing.md),
                    Text(
                      'Dès ${facility['minCredits'] ?? '-'} crédits',
                      style: AppTheme.textStyle(
                        KineticTypographyVariant.caption,
                        color: KineticColors.primary,
                      ),
                    ),
                  ],
                ),
                if (facility['description'] != null) ...[
                  const SizedBox(height: KineticSpacing.md),
                  Text(
                    facility['description'] as String,
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                  ),
                ],
                if ((facility['amenities'] as List).isNotEmpty) ...[
                  const SizedBox(height: KineticSpacing.md),
                  PPCard(
                    child: Text(
                      (facility['amenities'] as List).join(' • '),
                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                    ),
                  ),
                ],
                const SizedBox(height: KineticSpacing.lg),
                Text(
                  'CRÉNEAUX DISPONIBLES',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.label,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: KineticSpacing.sm),
                slotsAsync.when(
                  loading: () => const Padding(
                    padding: EdgeInsets.all(16),
                    child: CircularProgressIndicator(
                      color: KineticColors.primary,
                    ),
                  ),
                  error: (e, st) => Text(
                    'Créneaux indisponibles.',
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                  ),
                  data: (slots) {
                    if (slots.isEmpty) {
                      return Text(
                        'Aucun créneau disponible.',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.body,
                          color: KineticColors.onSurfaceVariant,
                        ),
                      );
                    }
                    return Column(
                      children: [
                        for (final slot in slots) ...[
                          _EmployeeSlotCard(
                            slot: slot,
                            onBook: () => context.push(
                              '/booking/${slot['id']}?facilityId=$facilityId',
                            ),
                          ),
                          const SizedBox(height: KineticSpacing.sm),
                        ],
                      ],
                    );
                  },
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _EmployeeSlotCard extends StatelessWidget {
  const _EmployeeSlotCard({required this.slot, required this.onBook});

  final Map<String, dynamic> slot;
  final VoidCallback onBook;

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
  static const _activityLabels = {
    'YOGA': 'Yoga',
    'PADEL': 'Padel',
    'SWIMMING': 'Natation',
    'CROSSFIT': 'CrossFit',
    'RUNNING': 'Running',
    'PILATES': 'Pilates',
    'MUSCULATION': 'Musculation',
    'BOXING': 'Boxe',
    'DANCE': 'Danse',
    'CYCLING': 'Cycling',
    'TENNIS': 'Tennis',
    'FOOTBALL': 'Football',
    'BASKETBALL': 'Basketball',
    'VOLLEYBALL': 'Volleyball',
  };

  String _twoDigits(int value) => value.toString().padLeft(2, '0');

  String _formatDate(DateTime value) {
    final local = value.toLocal();
    return '${_weekdays[local.weekday - 1]} ${local.day} ${_months[local.month - 1]}';
  }

  String _formatTime(DateTime value) {
    final local = value.toLocal();
    return '${_twoDigits(local.hour)}:${_twoDigits(local.minute)}';
  }

  @override
  Widget build(BuildContext context) {
    final start = DateTime.parse(slot['startAt'] as String);
    final end = DateTime.parse(slot['endAt'] as String);
    final capacity = (slot['capacity'] as num).toInt();
    final bookings = (slot['currentBookings'] as num).toInt();
    final available = (capacity - bookings).clamp(0, capacity);
    final isFull = slot['status'] == 'FULL' || available == 0;
    final activity =
        _activityLabels[slot['activityType']] ?? slot['activityType'] as String;

    return PPCard(
      padding: const EdgeInsets.all(KineticSpacing.md),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: KineticSpacing.sm,
                  vertical: KineticSpacing.xs,
                ),
                decoration: BoxDecoration(
                  color: KineticColors.primaryContainer,
                  borderRadius: BorderRadius.circular(KineticRadius.full),
                ),
                child: Text(
                  activity,
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.caption,
                    color: KineticColors.onPrimaryContainer,
                  ),
                ),
              ),
              const Spacer(),
              Text(
                '${slot['creditCost']} crédits',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.label,
                  color: KineticColors.primary,
                ),
              ),
            ],
          ),
          const SizedBox(height: KineticSpacing.md),
          Row(
            children: [
              const Icon(
                Icons.calendar_today_outlined,
                size: 18,
                color: KineticColors.onSurfaceVariant,
              ),
              const SizedBox(width: KineticSpacing.sm),
              Text(
                _formatDate(start),
                style: AppTheme.textStyle(KineticTypographyVariant.body),
              ),
            ],
          ),
          const SizedBox(height: KineticSpacing.sm),
          Row(
            children: [
              const Icon(
                Icons.schedule_outlined,
                size: 18,
                color: KineticColors.onSurfaceVariant,
              ),
              const SizedBox(width: KineticSpacing.sm),
              Text(
                '${_formatTime(start)}  —  ${_formatTime(end)}',
                style: AppTheme.textStyle(KineticTypographyVariant.title),
              ),
            ],
          ),
          const SizedBox(height: KineticSpacing.sm),
          Row(
            children: [
              const Icon(
                Icons.group_outlined,
                size: 18,
                color: KineticColors.onSurfaceVariant,
              ),
              const SizedBox(width: KineticSpacing.sm),
              Text(
                isFull
                    ? 'Créneau complet'
                    : '$available ${available == 1 ? 'place disponible' : 'places disponibles'}',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.caption,
                  color: isFull
                      ? KineticColors.warning
                      : KineticColors.onSurfaceVariant,
                ),
              ),
            ],
          ),
          const SizedBox(height: KineticSpacing.md),
          SizedBox(
            width: double.infinity,
            child: PPButton(
              title: isFull ? 'Complet' : 'Réserver ce créneau',
              size: PPButtonSize.sm,
              onPressed: isFull ? null : onBook,
            ),
          ),
        ],
      ),
    );
  }
}
