import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../application/wallet_providers.dart';

/// Port of `apps/mobile/src/app/purchase-success.tsx`.
class PurchaseSuccessScreen extends ConsumerWidget {
  const PurchaseSuccessScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final balance = ref.watch(walletBalanceProvider).valueOrNull?['balance'] ?? 0;

    return Scaffold(
      backgroundColor: KineticColors.background,
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.check_circle, size: 72, color: KineticColors.success),
              const SizedBox(height: KineticSpacing.md),
              Text('Paiement réussi !', style: AppTheme.textStyle(KineticTypographyVariant.title)),
              const SizedBox(height: KineticSpacing.sm),
              Text(
                'Nouveau solde : $balance crédits',
                style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
              ),
              const SizedBox(height: KineticSpacing.lg),
              PPButton(title: 'Explorer les salles', onPressed: () => context.go('/explore')),
              const SizedBox(height: KineticSpacing.sm),
              PPButton(title: "Retour à l'accueil", variant: PPButtonVariant.secondary, onPressed: () => context.go('/home')),
            ],
          ),
        ),
      ),
    );
  }
}
