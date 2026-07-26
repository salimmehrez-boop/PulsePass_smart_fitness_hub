import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_photo_hero.dart';
import '../application/partner_providers.dart';

/// Port of `apps/mobile/src/app/partner/dashboard.tsx`. No period picker
/// here (server returns a fixed window) and no refetch mechanism — matches
/// the RN app exactly.
class PartnerDashboardScreen extends ConsumerWidget {
  const PartnerDashboardScreen({super.key, this.showBack = true});

  final bool showBack;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final dashboardAsync = ref.watch(partnerDashboardProvider);
    final facilitiesAsync = ref.watch(partnerFacilitiesProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'ESPACE SALLE',
        showBack: showBack,
        onBack: showBack ? () => context.pop() : null,
      ),
      body: dashboardAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Impossible de charger le tableau de bord.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (dashboard) {
          final metrics = (dashboard['metrics'] as List)
              .cast<Map<String, dynamic>>();
          final metric = metrics.isEmpty ? null : metrics.first;
          final facilities = facilitiesAsync.valueOrNull ?? const [];
          final facility = facilities.isEmpty ? null : facilities.first;

          return ListView(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            children: [
              if (metric == null)
                Text(
                  'Aucune salle rattachée à votre compte.',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.body,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
              if (metric != null) ...[
                const PPPhotoHero(
                  assetPath: 'assets/images/hero-ain-diab-gym-v2.jpg',
                  eyebrow: 'CASABLANCA · AÏN DIAB',
                  title: 'Vos créneaux deviennent une opportunité',
                  subtitle:
                      'Ouvrez les bons horaires. PulsePass apporte un usage '
                      'additionnel.',
                ),
                const SizedBox(height: KineticSpacing.lg),
                PPCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        metric['facilityName'] as String,
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.headline,
                        ),
                      ),
                      if (facility?['address'] != null)
                        Text(
                          facility!['address'] as String,
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.caption,
                            color: KineticColors.onSurfaceVariant,
                          ),
                        ),
                      const SizedBox(height: KineticSpacing.sm),
                      Wrap(
                        spacing: KineticSpacing.sm,
                        runSpacing: KineticSpacing.sm,
                        children: [
                          _StatTile(
                            'Créneaux ouverts',
                            '${metric['upcomingSlots']}',
                          ),
                          _StatTile(
                            'Visites récentes',
                            '${metric['checkedInBookings']}',
                          ),
                          _StatTile(
                            'Réservations',
                            '${metric['totalBookings']}',
                          ),
                          _StatTile(
                            'Revenu net',
                            '${metric['netRevenueMad']} MAD',
                          ),
                        ],
                      ),
                    ],
                  ),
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

class _StatTile extends StatelessWidget {
  const _StatTile(this.label, this.value);

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 100,
      child: Column(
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
      ),
    );
  }
}
