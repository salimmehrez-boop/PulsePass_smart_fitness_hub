import 'dart:math' show max;

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/partner_providers.dart';
import '../data/partner_api.dart';

/// Port of `apps/mobile/src/app/partner/analytics.tsx`. Custom bar charts
/// (no chart library), matching the RN app's plain-View approach.
class PartnerAnalyticsScreen extends ConsumerStatefulWidget {
  const PartnerAnalyticsScreen({super.key});

  @override
  ConsumerState<PartnerAnalyticsScreen> createState() => _PartnerAnalyticsScreenState();
}

class _PartnerAnalyticsScreenState extends ConsumerState<PartnerAnalyticsScreen> {
  int _days = 30;

  @override
  Widget build(BuildContext context) {
    final analyticsAsync = ref.watch(partnerAnalyticsProvider(days: _days));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'ANALYTICS', showBack: true, onBack: () => context.pop()),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            child: Row(
              children: [
                for (final d in const [7, 14, 30]) ...[
                  ChoiceChip(
                    label: Text('$d jours'),
                    selected: _days == d,
                    onSelected: (_) => setState(() => _days = d),
                    selectedColor: KineticColors.primary,
                    labelStyle: TextStyle(color: _days == d ? KineticColors.onPrimary : KineticColors.onSurfaceVariant),
                    backgroundColor: KineticColors.surfaceContainerLow,
                  ),
                  const SizedBox(width: 8),
                ],
              ],
            ),
          ),
          Expanded(
            child: analyticsAsync.when(
              loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
              error: (e, st) => Center(child: Text('Impossible de charger les analytics.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
              data: (data) {
                final daily = (data['dailyCheckIns'] as List).cast<Map<String, dynamic>>();
                final breakdown = (data['activityBreakdown'] as List).cast<Map<String, dynamic>>();
                final facilities = (data['facilities'] as List).cast<Map<String, dynamic>>();
                final trends = data['trends'] as Map<String, dynamic>;
                final maxCount = daily.fold<num>(0, (m, d) => (d['count'] as num) > m ? d['count'] as num : m);
                final allZero = daily.every((d) => (d['count'] as num) == 0);

                return ListView(
                  padding: const EdgeInsets.fromLTRB(KineticSpacing.lg, 0, KineticSpacing.lg, KineticSpacing.lg),
                  children: [
                    Row(
                      children: [
                        Expanded(child: _TrendCard(label: 'Check-ins', value: '${daily.fold<num>(0, (s, d) => s + (d['count'] as num))}', change: trends['checkInsChange'] as num)),
                        const SizedBox(width: KineticSpacing.sm),
                        Expanded(child: _TrendCard(label: 'Revenus', value: '${daily.fold<num>(0, (s, d) => s + (d['revenue'] as num))} CR', change: trends['revenueChange'] as num)),
                      ],
                    ),
                    const SizedBox(height: KineticSpacing.lg),
                    PPCard(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('CHECK-INS PAR JOUR', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
                          const SizedBox(height: KineticSpacing.md),
                          if (allZero)
                            Text('Aucun check-in sur la période.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant))
                          else
                            SizedBox(
                              height: 120,
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  for (final d in daily)
                                    Expanded(
                                      child: Padding(
                                        padding: const EdgeInsets.symmetric(horizontal: 2),
                                        child: Container(
                                          height: maxCount == 0 ? 4 : max(4.0, ((d['count'] as num) / maxCount) * 120),
                                          decoration: BoxDecoration(
                                            color: (d['count'] as num) > 0 ? KineticColors.primary : KineticColors.surfaceContainerHigh,
                                            borderRadius: BorderRadius.circular(2),
                                          ),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                        ],
                      ),
                    ),
                    if (breakdown.isNotEmpty) ...[
                      const SizedBox(height: KineticSpacing.lg),
                      PPCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('RÉPARTITION PAR ACTIVITÉ', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
                            const SizedBox(height: KineticSpacing.md),
                            for (final a in breakdown) ...[
                              Padding(
                                padding: const EdgeInsets.symmetric(vertical: 4),
                                child: Row(
                                  children: [
                                    SizedBox(width: 90, child: Text(partnerActivityLabels[a['activityType']] ?? a['activityType'] as String, style: AppTheme.textStyle(KineticTypographyVariant.caption))),
                                    Expanded(
                                      child: ClipRRect(
                                        borderRadius: BorderRadius.circular(4),
                                        child: LinearProgressIndicator(
                                          value: (a['percentage'] as num) / 100,
                                          color: KineticColors.primary,
                                          backgroundColor: KineticColors.surfaceContainerHigh,
                                          minHeight: 8,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Text('${a['count']}', style: AppTheme.textStyle(KineticTypographyVariant.caption)),
                                  ],
                                ),
                              ),
                            ],
                          ],
                        ),
                      ),
                    ],
                    if (facilities.length > 1) ...[
                      const SizedBox(height: KineticSpacing.lg),
                      PPCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('CLASSEMENT DES SALLES', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
                            const SizedBox(height: KineticSpacing.md),
                            for (var i = 0; i < facilities.length; i++)
                              Padding(
                                padding: const EdgeInsets.symmetric(vertical: 4),
                                child: Text(
                                  '#${i + 1} ${facilities[i]['name']} — ${facilities[i]['checkIns']} check-ins · ${facilities[i]['revenue']} CR',
                                  style: AppTheme.textStyle(KineticTypographyVariant.body),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ],
                  ],
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _TrendCard extends StatelessWidget {
  const _TrendCard({required this.label, required this.value, required this.change});

  final String label;
  final String value;
  final num change;

  @override
  Widget build(BuildContext context) {
    final positive = change >= 0;
    return PPCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
          Text(value, style: AppTheme.textStyle(KineticTypographyVariant.title)),
          const SizedBox(height: 4),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
            decoration: BoxDecoration(
              color: (positive ? KineticColors.success : KineticColors.error).withValues(alpha: 0.15),
              borderRadius: BorderRadius.circular(KineticRadius.full),
            ),
            child: Text(
              '${positive ? '+' : ''}$change%',
              style: AppTheme.textStyle(KineticTypographyVariant.caption, color: positive ? KineticColors.success : KineticColors.error),
            ),
          ),
        ],
      ),
    );
  }
}
