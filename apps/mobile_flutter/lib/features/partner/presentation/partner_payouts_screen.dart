import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/partner_providers.dart';

/// Port of `apps/mobile/src/app/partner/payouts.tsx`. The CSV is generated
/// server-side (`GET /partner/payouts/export`) — the client just shares the
/// raw text via the OS share sheet, matching the RN app (no file writing,
/// no MIME type).
class PartnerPayoutsScreen extends ConsumerStatefulWidget {
  const PartnerPayoutsScreen({super.key, this.showBack = true});

  final bool showBack;

  @override
  ConsumerState<PartnerPayoutsScreen> createState() =>
      _PartnerPayoutsScreenState();
}

class _PartnerPayoutsScreenState extends ConsumerState<PartnerPayoutsScreen> {
  bool _isExporting = false;

  Future<void> _export() async {
    setState(() => _isExporting = true);
    try {
      final csv = await ref.read(partnerApiProvider).exportPayoutsCsv();
      await Share.share(csv, subject: 'Versements PulsePass');
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text("Erreur lors de l'export.")),
        );
      }
    } finally {
      if (mounted) setState(() => _isExporting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final payoutsAsync = ref.watch(partnerPayoutsProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'VERSEMENTS',
        showBack: widget.showBack,
        onBack: widget.showBack ? () => context.pop() : null,
      ),
      body: payoutsAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Impossible de charger les versements.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (payouts) {
          final paid = payouts.fold<num>(
            0,
            (s, p) => s + ((p['paidMad'] as num?) ?? 0),
          );
          final forecast = payouts.fold<num>(
            0,
            (s, p) => s + ((p['forecastMad'] as num?) ?? 0),
          );

          return ListView(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            children: [
              Row(
                children: [
                  Expanded(
                    child: PPCard(
                      child: Column(
                        children: [
                          Text(
                            '$paid MAD',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.title,
                              color: KineticColors.success,
                            ),
                          ),
                          Text(
                            'Déjà reçu',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: KineticSpacing.sm),
                  Expanded(
                    child: PPCard(
                      child: Column(
                        children: [
                          Text(
                            '$forecast MAD',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.title,
                              color: KineticColors.primary,
                            ),
                          ),
                          Text(
                            'À recevoir',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: KineticSpacing.md),
              PPButton(
                title: 'CSV',
                variant: PPButtonVariant.secondary,
                loading: _isExporting,
                onPressed: payouts.isEmpty ? null : _export,
              ),
              const SizedBox(height: KineticSpacing.lg),
              if (payouts.isEmpty)
                Text(
                  'Aucun versement.',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.body,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
              for (final p in payouts) ...[
                PPCard(
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              p['facilityName'] as String,
                              style: AppTheme.textStyle(
                                KineticTypographyVariant.title,
                              ),
                            ),
                            Text(
                              '${p['paidBookings'] ?? 0} payée(s) · ${p['forecastBookings'] ?? 0} à prévoir',
                              style: AppTheme.textStyle(
                                KineticTypographyVariant.caption,
                                color: KineticColors.onSurfaceVariant,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Text(
                        '${p['netMad']} MAD',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.title,
                          color: KineticColors.primary,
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
    );
  }
}
