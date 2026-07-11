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
      appBar: PPAppHeader(title: 'SALLE', showBack: true, onBack: () => context.pop()),
      body: facilityAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(child: Text('Impossible de charger cette salle.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
        data: (facility) {
          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(facilityDetailProvider(facilityId));
              ref.invalidate(facilitySlotsProvider(facilityId));
            },
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                Text(facility['name'] as String, style: AppTheme.textStyle(KineticTypographyVariant.headline)),
                const SizedBox(height: 4),
                Text(facility['address'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
                const SizedBox(height: KineticSpacing.sm),
                Row(
                  children: [
                    Text('★ ${facility['rating']} (${facility['reviewCount']} avis)', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.success)),
                    const SizedBox(width: KineticSpacing.md),
                    Text('Dès ${facility['minCredits'] ?? '-'} crédits', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.primary)),
                  ],
                ),
                if (facility['description'] != null) ...[
                  const SizedBox(height: KineticSpacing.md),
                  Text(facility['description'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body)),
                ],
                if ((facility['amenities'] as List).isNotEmpty) ...[
                  const SizedBox(height: KineticSpacing.md),
                  PPCard(child: Text((facility['amenities'] as List).join(' • '), style: AppTheme.textStyle(KineticTypographyVariant.body))),
                ],
                const SizedBox(height: KineticSpacing.lg),
                Text('CRÉNEAUX DISPONIBLES', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
                const SizedBox(height: KineticSpacing.sm),
                slotsAsync.when(
                  loading: () => const Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator(color: KineticColors.primary)),
                  error: (e, st) => Text('Créneaux indisponibles.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
                  data: (slots) {
                    if (slots.isEmpty) {
                      return Text('Aucun créneau disponible.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant));
                    }
                    return Column(
                      children: [
                        for (final slot in slots) ...[
                          PPCard(
                            child: Row(
                              children: [
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Text('${slot['startAt']} — ${slot['endAt']}', style: AppTheme.textStyle(KineticTypographyVariant.body)),
                                      Text(
                                        '${slot['activityType']} · ${slot['currentBookings']}/${slot['capacity']} places · ${slot['creditCost']} CR',
                                        style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                                      ),
                                    ],
                                  ),
                                ),
                                SizedBox(
                                  width: 110,
                                  child: PPButton(
                                    title: slot['status'] == 'FULL' ? 'Complet' : 'Réserver',
                                    size: PPButtonSize.sm,
                                    onPressed: slot['status'] == 'FULL'
                                        ? null
                                        : () => context.push('/booking/${slot['id']}?facilityId=$facilityId'),
                                  ),
                                ),
                              ],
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
