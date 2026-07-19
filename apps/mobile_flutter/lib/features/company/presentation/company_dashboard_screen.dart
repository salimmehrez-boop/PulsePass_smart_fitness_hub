import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
import '../application/company_providers.dart';

class CompanyDashboardScreen extends ConsumerWidget {
  const CompanyDashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final organization = ref.watch(authControllerProvider).user?.organization;
    if (organization == null) {
      return const Scaffold(
        body: Center(child: Text('Entreprise introuvable.')),
      );
    }
    final dashboard = ref.watch(companyDashboardProvider(organization.id));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: organization.name.toUpperCase()),
      body: dashboard.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (_, _) => Center(
          child: Text(
            'Impossible de charger le tableau de bord.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (data) => RefreshIndicator(
          onRefresh: () async =>
              ref.invalidate(companyDashboardProvider(organization.id)),
          child: ListView(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            children: [
              Text(
                'Avantage fitness corporate',
                style: AppTheme.textStyle(KineticTypographyVariant.headline),
              ),
              const SizedBox(height: KineticSpacing.xs),
              Text(
                'Pilotage agrégé — aucune donnée fitness individuelle.',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.caption,
                  color: KineticColors.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: KineticSpacing.lg),
              Wrap(
                spacing: KineticSpacing.sm,
                runSpacing: KineticSpacing.sm,
                children: [
                  _Metric(
                    'Employés actifs',
                    '${data['activeEmployees']}',
                    Icons.people,
                  ),
                  _Metric(
                    'Invitations',
                    '${data['pendingInvitations']}',
                    Icons.mail_outline,
                  ),
                  _Metric(
                    'Réservations / mois',
                    '${data['bookingsThisMonth']}',
                    Icons.event_available,
                  ),
                  _Metric(
                    'Visites vérifiées',
                    '${data['visitsThisMonth']}',
                    Icons.verified,
                  ),
                  _Metric(
                    'Crédits utilisés',
                    '${data['creditsUsedThisMonth']}',
                    Icons.bolt,
                  ),
                  _Metric(
                    'Financé / mois',
                    '${data['employerFundedThisMonth']} MAD',
                    Icons.wallet,
                  ),
                ],
              ),
              const SizedBox(height: KineticSpacing.lg),
              PPCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Politique du pilote',
                      style: AppTheme.textStyle(KineticTypographyVariant.title),
                    ),
                    const SizedBox(height: KineticSpacing.sm),
                    _PolicyRow(
                      'Contribution entreprise',
                      '${organization.employerContribution} MAD',
                    ),
                    _PolicyRow(
                      'Contribution employé',
                      '${organization.employeeContribution} MAD',
                    ),
                    _PolicyRow(
                      'Plafond mensuel',
                      '${organization.monthlyWalletCap} MAD',
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _Metric extends StatelessWidget {
  const _Metric(this.label, this.value, this.icon);
  final String label;
  final String value;
  final IconData icon;

  @override
  Widget build(BuildContext context) => SizedBox(
    width:
        (MediaQuery.sizeOf(context).width -
            KineticSpacing.lg * 2 -
            KineticSpacing.sm) /
        2,
    child: PPCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: KineticColors.primary, size: 20),
          const SizedBox(height: KineticSpacing.sm),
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
    ),
  );
}

class _PolicyRow extends StatelessWidget {
  const _PolicyRow(this.label, this.value);
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 5),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: AppTheme.textStyle(KineticTypographyVariant.body)),
        Text(
          value,
          style: AppTheme.textStyle(
            KineticTypographyVariant.label,
            color: KineticColors.primary,
          ),
        ),
      ],
    ),
  );
}
