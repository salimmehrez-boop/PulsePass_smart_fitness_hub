import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/wallet_providers.dart';

/// Port of `apps/mobile/src/app/purchase-credits.tsx`. The tier labels/
/// features below are purely presentational (index-based, not server data)
/// — matches the RN app exactly (`PACK_TIERS`/`PACK_NAMES`/`PACK_FEATURES`
/// keyed by array position, not by any field on `CreditPackage`).
const _tierLabels = ['ENTRY LEVEL', 'RECOMMANDÉ', 'POWER USER'];
const _tierNames = ['Pack Découverte', 'Pack Performance', 'Pack Elite Command'];

class PurchaseCreditsScreen extends ConsumerWidget {
  const PurchaseCreditsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final packagesAsync = ref.watch(creditPackagesProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'CRÉDITS', showBack: true, onBack: () => context.pop()),
      body: packagesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text('Impossible de charger les packs.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (packages) {
          return ListView(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            children: [
              for (var i = 0; i < packages.length; i++) ...[
                _PackageCard(
                  pkg: packages[i],
                  tierLabel: i < _tierLabels.length ? _tierLabels[i] : null,
                  name: i < _tierNames.length ? _tierNames[i] : (packages[i]['credits']).toString(),
                  highlighted: i == 1,
                  onBuy: () => context.push('/checkout?packageId=${packages[i]['id']}'),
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

class _PackageCard extends StatelessWidget {
  const _PackageCard({
    required this.pkg,
    required this.name,
    required this.onBuy,
    this.tierLabel,
    this.highlighted = false,
  });

  final Map<String, dynamic> pkg;
  final String? tierLabel;
  final String name;
  final bool highlighted;
  final VoidCallback onBuy;

  @override
  Widget build(BuildContext context) {
    final credits = (pkg['credits'] as num) + ((pkg['bonusCredits'] as num?) ?? 0);
    final price = (pkg['price'] as num) / 100;

    return PPCard(
      glow: highlighted,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          if (tierLabel != null)
            Text(tierLabel!, style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)),
          const SizedBox(height: 4),
          Text(name, style: AppTheme.textStyle(KineticTypographyVariant.title)),
          const SizedBox(height: KineticSpacing.sm),
          Text('$credits crédits', style: AppTheme.textStyle(KineticTypographyVariant.headline, color: KineticColors.primary)),
          const SizedBox(height: KineticSpacing.sm),
          Text(
            '${price.toStringAsFixed(0)} ${(pkg['currency'] as String).toUpperCase()}',
            style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
          ),
          const SizedBox(height: KineticSpacing.md),
          PPButton(title: 'Acheter', onPressed: onBuy),
        ],
      ),
    );
  }
}
