import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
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

          return ListView(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            children: [
              Text(
                '${dashboard['periodStart']} — ${dashboard['periodEnd']}',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.caption,
                  color: KineticColors.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: KineticSpacing.lg),
              if (metrics.isEmpty)
                Text(
                  'Aucune salle rattachée à votre compte.',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.body,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
              for (final m in metrics) ...[
                PPCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        m['facilityName'] as String,
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.title,
                        ),
                      ),
                      const SizedBox(height: KineticSpacing.sm),
                      Wrap(
                        spacing: KineticSpacing.sm,
                        runSpacing: KineticSpacing.sm,
                        children: [
                          _StatTile('Revenu net', '${m['netRevenueMad']} MAD'),
                          _StatTile('Check-ins', '${m['checkedInBookings']}'),
                          _StatTile('Réservations', '${m['totalBookings']}'),
                          _StatTile('Remplissage', '${m['fillRate']}%'),
                          _StatTile('No-shows', '${m['noShows']}'),
                          _StatTile('Membres actifs', '${m['activeMembers']}'),
                          _StatTile(
                            'Créneaux à venir',
                            '${m['upcomingSlots']}',
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: KineticSpacing.md),
              ],
              const SizedBox(height: KineticSpacing.md),
              _NavButton(
                label: 'Analytics',
                onTap: () => context.push('/partner/analytics'),
              ),
              _NavButton(
                label: 'Gérer les créneaux',
                onTap: () => context.push('/partner/slots'),
              ),
              _NavButton(
                label: 'Check-ins du jour',
                onTap: () => context.push('/partner/check-ins'),
              ),
              _NavButton(
                label: 'Versements',
                onTap: () => context.push('/partner/payouts'),
              ),
              _NavButton(
                label: 'Paramètres des salles',
                onTap: () => context.push('/partner/facilities'),
              ),
              _NavButton(
                label: 'Scanner un check-in',
                onTap: () => context.push('/partner/check-in'),
              ),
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

class _NavButton extends StatelessWidget {
  const _NavButton({required this.label, required this.onTap});

  final String label;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: KineticSpacing.sm),
      child: PPCard(
        onTap: onTap,
        child: Row(
          children: [
            Expanded(
              child: Text(
                label,
                style: AppTheme.textStyle(KineticTypographyVariant.body),
              ),
            ),
            const Icon(
              Icons.chevron_right,
              color: KineticColors.onSurfaceVariant,
            ),
          ],
        ),
      ),
    );
  }
}
