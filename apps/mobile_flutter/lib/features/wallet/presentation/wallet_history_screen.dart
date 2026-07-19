import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/wallet_providers.dart';

const _typeMeta = {
  'PURCHASE': (
    label: 'Recharge',
    sign: '+',
    color: KineticColors.success,
    icon: Icons.arrow_upward,
  ),
  'DEBIT': (
    label: 'Séance',
    sign: '-',
    color: KineticColors.error,
    icon: Icons.arrow_downward,
  ),
  'REFUND': (
    label: 'Remboursement',
    sign: '+',
    color: KineticColors.primary,
    icon: Icons.undo,
  ),
  'BONUS': (
    label: 'Bonus badge',
    sign: '+',
    color: KineticColors.tertiary,
    icon: Icons.star,
  ),
};

String _formatDate(String iso) {
  final d = DateTime.parse(iso).toLocal();
  final now = DateTime.now();
  final time =
      '${d.hour.toString().padLeft(2, '0')}:${d.minute.toString().padLeft(2, '0')}';
  if (d.year == now.year && d.month == now.month && d.day == now.day) {
    return "Aujourd'hui, $time";
  }
  final yesterday = now.subtract(const Duration(days: 1));
  if (d.year == yesterday.year &&
      d.month == yesterday.month &&
      d.day == yesterday.day) {
    return 'Hier, $time';
  }
  const months = [
    'janv.',
    'févr.',
    'mars',
    'avr.',
    'mai',
    'juin',
    'juil.',
    'août',
    'sept.',
    'oct.',
    'nov.',
    'déc.',
  ];
  final yearSuffix = d.year != now.year ? ' ${d.year}' : '';
  return '${d.day} ${months[d.month - 1]}$yearSuffix, $time';
}

/// Port of `apps/mobile/src/app/wallet-history.tsx`.
class WalletHistoryScreen extends ConsumerWidget {
  const WalletHistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final transactionsAsync = ref.watch(transactionsProvider);
    final wallet = ref.watch(walletBalanceProvider).valueOrNull;
    final balance = wallet?['balance'] ?? 0;
    final employerBalance = wallet?['employerBalance'] ?? 0;
    final employeeBalance = wallet?['employeeBalance'] ?? 0;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'PORTEFEUILLE',
        showBack: true,
        onBack: () => context.pop(),
      ),
      body: transactionsAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Impossible de charger ton historique.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (transactions) {
          num totalIn = 0;
          num totalOut = 0;
          for (final t in transactions) {
            final amount = t['amount'] as num;
            if (t['type'] == 'DEBIT') {
              totalOut += amount;
            } else {
              totalIn += amount;
            }
          }

          return RefreshIndicator(
            onRefresh: () async {
              ref.invalidate(transactionsProvider);
              ref.invalidate(walletBalanceProvider);
            },
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                PPCard(
                  child: Column(
                    children: [
                      Text(
                        '$balance crédits',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.headline,
                          color: KineticColors.primary,
                        ),
                      ),
                      const SizedBox(height: KineticSpacing.sm),
                      Text(
                        'Entreprise $employerBalance · Personnel $employeeBalance',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.caption,
                          color: KineticColors.onSurfaceVariant,
                        ),
                      ),
                      const SizedBox(height: KineticSpacing.sm),
                      Row(
                        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                        children: [
                          Column(
                            children: [
                              Text(
                                '+$totalIn',
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.title,
                                  color: KineticColors.success,
                                ),
                              ),
                              Text(
                                'Reçu',
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.caption,
                                ),
                              ),
                            ],
                          ),
                          Column(
                            children: [
                              Text(
                                '-$totalOut',
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.title,
                                  color: KineticColors.error,
                                ),
                              ),
                              Text(
                                'Dépensé',
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.caption,
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: KineticSpacing.lg),
                Text(
                  'HISTORIQUE',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.label,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: KineticSpacing.sm),
                if (transactions.isEmpty)
                  Padding(
                    padding: const EdgeInsets.all(KineticSpacing.lg),
                    child: Text(
                      'Aucune transaction.',
                      style: AppTheme.textStyle(
                        KineticTypographyVariant.body,
                        color: KineticColors.onSurfaceVariant,
                      ),
                    ),
                  ),
                for (final t in transactions) ...[
                  Builder(
                    builder: (context) {
                      final meta = _typeMeta[t['type']];
                      return PPCard(
                        child: Row(
                          children: [
                            Icon(
                              meta?.icon ?? Icons.swap_horiz,
                              color:
                                  meta?.color ?? KineticColors.onSurfaceVariant,
                              size: 20,
                            ),
                            const SizedBox(width: KineticSpacing.md),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    meta?.label ?? t['type'] as String,
                                    style: AppTheme.textStyle(
                                      KineticTypographyVariant.body,
                                    ),
                                  ),
                                  Text(
                                    _formatDate(t['createdAt'] as String),
                                    style: AppTheme.textStyle(
                                      KineticTypographyVariant.caption,
                                      color: KineticColors.onSurfaceVariant,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              '${meta?.sign ?? '+'}${t['amount']}',
                              style: AppTheme.textStyle(
                                KineticTypographyVariant.title,
                                color: meta?.color ?? KineticColors.onSurface,
                              ),
                            ),
                          ],
                        ),
                      );
                    },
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
}
