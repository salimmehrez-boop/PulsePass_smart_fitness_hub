import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../auth/application/auth_controller.dart';
import '../application/company_providers.dart';

class CompanyEmployeesScreen extends ConsumerWidget {
  const CompanyEmployeesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final organization = ref.watch(authControllerProvider).user?.organization;
    if (organization == null) return const SizedBox.shrink();
    final members = ref.watch(companyMembersProvider(organization.id));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'ÉLIGIBILITÉ'),
      body: members.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (_, _) => Center(
          child: Text(
            'Impossible de charger les comptes.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (items) {
          final employees = items
              .where((item) => item['role'] == 'EMPLOYEE')
              .toList();
          return RefreshIndicator(
            onRefresh: () async =>
                ref.invalidate(companyMembersProvider(organization.id)),
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                Text(
                  'Comptes employés',
                  style: AppTheme.textStyle(KineticTypographyVariant.headline),
                ),
                const SizedBox(height: KineticSpacing.xs),
                Text(
                  'Aucun fichier RH n’est importé. Chaque employé s’inscrit via son invitation.',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.caption,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: KineticSpacing.lg),
                if (employees.isEmpty)
                  Text(
                    'Aucun employé inscrit.',
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                  ),
                for (final member in employees) ...[
                  PPCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          _memberName(member),
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.title,
                          ),
                        ),
                        Text(
                          member['user']['email'] as String,
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.caption,
                            color: KineticColors.onSurfaceVariant,
                          ),
                        ),
                        const SizedBox(height: KineticSpacing.sm),
                        Text(
                          member['status'] as String,
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.label,
                            color: member['status'] == 'ACTIVE'
                                ? KineticColors.success
                                : KineticColors.error,
                          ),
                        ),
                        const SizedBox(height: KineticSpacing.md),
                        Row(
                          children: [
                            Expanded(
                              child: PPButton(
                                title: 'Cofinancer',
                                size: PPButtonSize.sm,
                                onPressed: member['status'] == 'ACTIVE'
                                    ? () => _promptFunding(
                                        context,
                                        ref,
                                        organization.id,
                                        member['id'] as String,
                                        organization.monthlyWalletCap,
                                      )
                                    : null,
                              ),
                            ),
                            const SizedBox(width: KineticSpacing.sm),
                            Expanded(
                              child: PPButton(
                                title: member['status'] == 'ACTIVE'
                                    ? 'Suspendre'
                                    : 'Réactiver',
                                size: PPButtonSize.sm,
                                variant: PPButtonVariant.secondary,
                                onPressed: () => _setStatus(
                                  ref,
                                  organization.id,
                                  member['id'] as String,
                                  member['status'] == 'ACTIVE'
                                      ? 'SUSPENDED'
                                      : 'ACTIVE',
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                ],
              ],
            ),
          );
        },
      ),
    );
  }

  String _memberName(Map<String, dynamic> member) {
    final user = member['user'] as Map<String, dynamic>;
    return [
      user['firstName'],
      user['lastName'],
    ].whereType<String>().where((v) => v.isNotEmpty).join(' ');
  }

  Future<void> _fund(
    WidgetRef ref,
    String organizationId,
    String memberId,
    int amount,
  ) async {
    try {
      await ref
          .read(companyApiProvider)
          .fundEmployee(organizationId, memberId, amount);
      ref.invalidate(companyMembersProvider(organizationId));
      ref.invalidate(companyDashboardProvider(organizationId));
    } catch (_) {
      rethrow;
    }
  }

  Future<void> _promptFunding(
    BuildContext context,
    WidgetRef ref,
    String organizationId,
    String memberId,
    int monthlyThreshold,
  ) async {
    final controller = TextEditingController();
    final amount = await showDialog<int>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        title: const Text('Cofinancement libre'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            PPInput(
              controller: controller,
              label: 'Montant (MAD)',
              keyboardType: TextInputType.number,
            ),
            const SizedBox(height: KineticSpacing.sm),
            Text(
              'Seuil de contrôle mensuel : $monthlyThreshold MAD.',
              style: AppTheme.textStyle(
                KineticTypographyVariant.caption,
                color: KineticColors.onSurfaceVariant,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(dialogContext),
            child: const Text('Annuler'),
          ),
          TextButton(
            onPressed: () {
              final value = int.tryParse(controller.text);
              if (value != null && value > 0) {
                Navigator.pop(dialogContext, value);
              }
            },
            child: const Text('Confirmer'),
          ),
        ],
      ),
    );
    controller.dispose();
    if (amount == null || !context.mounted) return;
    try {
      await _fund(ref, organizationId, memberId, amount);
      if (context.mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('$amount MAD ajoutés.')));
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Seuil mensuel dépassé ou opération impossible.'),
          ),
        );
      }
    }
  }

  Future<void> _setStatus(
    WidgetRef ref,
    String organizationId,
    String memberId,
    String status,
  ) async {
    await ref
        .read(companyApiProvider)
        .updateMember(organizationId, memberId, status);
    ref.invalidate(companyMembersProvider(organizationId));
    ref.invalidate(companyDashboardProvider(organizationId));
  }
}
