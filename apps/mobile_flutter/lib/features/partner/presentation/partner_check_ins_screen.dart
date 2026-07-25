import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/partner_providers.dart';

/// Port of `apps/mobile/src/app/partner/check-ins.tsx` — flat list, no
/// filters/pagination, matching the RN app.
class PartnerCheckInsScreen extends ConsumerWidget {
  const PartnerCheckInsScreen({super.key, this.showBack = true});

  final bool showBack;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final checkInsAsync = ref.watch(partnerCheckInsProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'VISITES',
        showBack: showBack,
        onBack: showBack ? () => context.pop() : null,
      ),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: KineticColors.primary,
        foregroundColor: KineticColors.onPrimary,
        onPressed: () => context.push('/partner/check-in'),
        icon: const Icon(Icons.qr_code_scanner),
        label: const Text('Scanner'),
      ),
      body: checkInsAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Impossible de charger les check-ins.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (checkIns) {
          if (checkIns.isEmpty) {
            return Center(
              child: Text(
                'Aucun check-in enregistré.',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.body,
                  color: KineticColors.onSurfaceVariant,
                ),
              ),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.fromLTRB(
              KineticSpacing.lg,
              KineticSpacing.lg,
              KineticSpacing.lg,
              96,
            ),
            itemCount: checkIns.length + 1,
            separatorBuilder: (_, _) =>
                const SizedBox(height: KineticSpacing.sm),
            itemBuilder: (context, i) {
              if (i == 0) {
                return PPCard(
                  child: Row(
                    children: [
                      const Icon(
                        Icons.how_to_reg,
                        color: KineticColors.primary,
                      ),
                      const SizedBox(width: KineticSpacing.md),
                      Expanded(
                        child: Text(
                          'Visites enregistrées',
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.body,
                          ),
                        ),
                      ),
                      Text(
                        '${checkIns.length}',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.title,
                          color: KineticColors.primary,
                        ),
                      ),
                    ],
                  ),
                );
              }
              i -= 1;
              final c = checkIns[i];
              final user = c['user'] as Map<String, dynamic>;
              final facility = c['facility'] as Map<String, dynamic>;
              final name = user['firstName'] != null
                  ? '${user['firstName']} ${user['lastName'] ?? ''}'.trim()
                  : user['email'] as String;

              return PPCard(
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            name,
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.body,
                            ),
                          ),
                          Text(
                            facility['name'] as String,
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                              color: KineticColors.onSurfaceVariant,
                            ),
                          ),
                          Text(
                            '${c['activityType']} · ${c['checkedInAt']}',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                              color: KineticColors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    Text(
                      '${c['creditsDeducted']} CR',
                      style: AppTheme.textStyle(
                        KineticTypographyVariant.body,
                        color: KineticColors.success,
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}
