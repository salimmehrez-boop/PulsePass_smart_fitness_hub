import 'package:flutter/foundation.dart' show kDebugMode;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/wallet_providers.dart';

/// Port of `apps/mobile/src/app/checkout.tsx`. The RN app branches on
/// `NODE_ENV !== 'production'` to call `simulatePurchase` directly instead of
/// going through the CMI WebView — ported here as `kDebugMode`, a build-time
/// flag rather than a runtime toggle, matching the original semantics.
class CheckoutScreen extends ConsumerStatefulWidget {
  const CheckoutScreen({super.key, required this.packageId});

  final String packageId;

  @override
  ConsumerState<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends ConsumerState<CheckoutScreen> {
  bool _isLoading = false;
  String? _error;
  String? _paymentUrl;

  Future<void> _pay() async {
    setState(() {
      _error = null;
      _isLoading = true;
    });
    try {
      if (kDebugMode) {
        await ref.read(walletApiProvider).simulatePurchase(widget.packageId);
        ref.invalidate(walletBalanceProvider);
        if (mounted) context.pushReplacement('/purchase-success');
        return;
      }
      final intent = await ref.read(walletApiProvider).createPurchaseIntent(widget.packageId);
      setState(() => _paymentUrl = intent['paymentUrl'] as String);
    } catch (_) {
      setState(() => _error = 'Impossible de lancer le paiement.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _onPaymentOk() async {
    try {
      await ref.read(walletApiProvider).simulatePurchase(widget.packageId);
    } catch (_) {
      // Best-effort wallet-balance resync; the CMI webhook already confirmed server-side.
    }
    ref.invalidate(walletBalanceProvider);
    if (mounted) context.pushReplacement('/purchase-success');
  }

  @override
  Widget build(BuildContext context) {
    final packagesAsync = ref.watch(creditPackagesProvider);

    if (_paymentUrl != null) return _buildWebView(_paymentUrl!);

    return Scaffold(
      backgroundColor: KineticColors.background,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          child: packagesAsync.when(
            loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
            error: (e, st) => Center(child: Text('Impossible de charger le pack.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
            data: (packages) {
              final pkg = packages.firstWhere((p) => p['id'] == widget.packageId, orElse: () => packages.first);
              final credits = (pkg['credits'] as num) + ((pkg['bonusCredits'] as num?) ?? 0);
              final price = (pkg['price'] as num) / 100;

              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('PAIEMENT', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)),
                  const SizedBox(height: KineticSpacing.md),
                  PPCard(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text('$credits crédits', style: AppTheme.textStyle(KineticTypographyVariant.headline, color: KineticColors.primary)),
                        const SizedBox(height: 4),
                        Text(
                          '${price.toStringAsFixed(0)} ${(pkg['currency'] as String).toUpperCase()}',
                          style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
                        ),
                      ],
                    ),
                  ),
                  if (_error != null) ...[
                    const SizedBox(height: KineticSpacing.md),
                    Text(_error!, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
                  ],
                  const Spacer(),
                  PPButton(title: 'Payer avec CMI', onPressed: _pay, loading: _isLoading),
                  const SizedBox(height: KineticSpacing.sm),
                  PPButton(title: 'Annuler', variant: PPButtonVariant.ghost, onPressed: () => context.pop()),
                ],
              );
            },
          ),
        ),
      ),
    );
  }

  Widget _buildWebView(String url) {
    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (request) {
            if (request.url.contains('/cmi/ok')) {
              _onPaymentOk();
              return NavigationDecision.prevent;
            }
            if (request.url.contains('/cmi/fail')) {
              setState(() {
                _paymentUrl = null;
                _error = 'Paiement refusé. Veuillez réessayer.';
              });
              return NavigationDecision.prevent;
            }
            return NavigationDecision.navigate;
          },
        ),
      )
      ..loadRequest(Uri.parse(url));

    return Scaffold(
      backgroundColor: KineticColors.background,
      body: SafeArea(
        child: Column(
          children: [
            Padding(
              padding: const EdgeInsets.all(KineticSpacing.md),
              child: Row(
                children: [
                  Text('PAIEMENT CMI', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)),
                  const Spacer(),
                  TextButton(
                    onPressed: () => setState(() {
                      _paymentUrl = null;
                      _error = 'Paiement annulé.';
                    }),
                    child: const Text('Annuler'),
                  ),
                ],
              ),
            ),
            Expanded(child: WebViewWidget(controller: controller)),
          ],
        ),
      ),
    );
  }
}
