import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../../../core/providers/core_providers.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../application/bookings_providers.dart';

const _refreshIntervalSeconds = 15;

enum _NfcState { idle, writing, success, error }

/// Port of `apps/mobile/src/app/access-pass/[id].tsx` — QR + NFC write,
/// 15s auto-refresh, offline-aware (falls back to the last known pass with
/// a stale-countdown rather than blanking the screen on refresh failure).
class AccessPassScreen extends ConsumerStatefulWidget {
  const AccessPassScreen({super.key, required this.bookingId});

  final String bookingId;

  @override
  ConsumerState<AccessPassScreen> createState() => _AccessPassScreenState();
}

class _AccessPassScreenState extends ConsumerState<AccessPassScreen> {
  Map<String, dynamic>? _pass;
  String? _error;
  bool _isOffline = false;
  bool _nfcSupported = false;
  _NfcState _nfcState = _NfcState.idle;
  Timer? _refreshTimer;
  Timer? _countdownTimer;
  int _secondsLeft = 0;

  @override
  void initState() {
    super.initState();
    _checkNfc();
    _fetchPass();
    _refreshTimer = Timer.periodic(const Duration(seconds: _refreshIntervalSeconds), (_) => _fetchPass());
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (_) => _tickCountdown());
  }

  @override
  void dispose() {
    _refreshTimer?.cancel();
    _countdownTimer?.cancel();
    super.dispose();
  }

  Future<void> _checkNfc() async {
    final supported = await ref.read(nfcServiceProvider).isSupported();
    if (mounted) setState(() => _nfcSupported = supported);
  }

  void _tickCountdown() {
    final expiresAt = _pass != null ? DateTime.tryParse(_pass!['expiresAt'] as String) : null;
    if (expiresAt == null) return;
    final remaining = expiresAt.difference(DateTime.now()).inSeconds;
    if (mounted) setState(() => _secondsLeft = remaining.clamp(0, 1 << 30));
  }

  Future<void> _fetchPass() async {
    try {
      final pass = await ref.read(bookingsApiProvider).generateAccessPass(widget.bookingId);
      if (!mounted) return;
      setState(() {
        _pass = pass;
        _error = null;
        _isOffline = false;
      });
    } catch (_) {
      if (!mounted) return;
      if (_pass != null) {
        setState(() => _isOffline = true);
      } else {
        setState(() => _error = 'Impossible de charger le pass.');
      }
    }
  }

  Future<void> _handleNfcWrite() async {
    if (_pass == null) return;
    setState(() => _nfcState = _NfcState.writing);
    final passString = '${_pass!['payload']}|${_pass!['signature']}';
    final ok = await ref.read(nfcServiceProvider).writePassToTag(passString);
    if (!mounted) return;
    setState(() => _nfcState = ok ? _NfcState.success : _NfcState.error);
    if (ok) {
      Future.delayed(const Duration(seconds: 3), () {
        if (mounted) setState(() => _nfcState = _NfcState.idle);
      });
    }
  }

  Future<void> _cancelNfc() async {
    await ref.read(nfcServiceProvider).cancel();
    if (mounted) setState(() => _nfcState = _NfcState.idle);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'MON PASS', showBack: true, onBack: () => context.pop()),
      body: _pass == null
          ? Center(
              child: _error != null
                  ? Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(_error!, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
                        const SizedBox(height: KineticSpacing.md),
                        PPButton(title: 'Réessayer', onPressed: _fetchPass),
                      ],
                    )
                  : const CircularProgressIndicator(color: KineticColors.primary),
            )
          : SingleChildScrollView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              child: Column(
                children: [
                  if (_isOffline) ...[
                    Container(
                      width: double.infinity,
                      padding: const EdgeInsets.all(KineticSpacing.sm),
                      decoration: BoxDecoration(color: KineticColors.error, borderRadius: BorderRadius.circular(KineticRadius.md)),
                      child: Text('Mode hors ligne — dernier pass connu affiché', textAlign: TextAlign.center, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onError)),
                    ),
                    const SizedBox(height: KineticSpacing.md),
                  ],
                  Container(
                    padding: const EdgeInsets.all(KineticSpacing.lg),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(KineticRadius.lg)),
                    child: QrImageView(data: '${_pass!['payload']}|${_pass!['signature']}', size: 250),
                  ),
                  const SizedBox(height: KineticSpacing.md),
                  Text(_pass!['payload'] as String, style: AppTheme.textStyle(KineticTypographyVariant.label)),
                  const SizedBox(height: 4),
                  Text(
                    'Signature: ${(_pass!['signature'] as String).substring(0, 16)}…',
                    style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  Text(
                    'Expire dans ${_secondsLeft}s',
                    style: AppTheme.textStyle(KineticTypographyVariant.label, color: _secondsLeft <= 3 ? KineticColors.error : KineticColors.primary),
                  ),
                  const SizedBox(height: KineticSpacing.md),
                  PPButton(title: 'Rafraîchir', variant: PPButtonVariant.ghost, onPressed: _isOffline ? null : _fetchPass),
                  if (_nfcSupported) ...[
                    const SizedBox(height: KineticSpacing.lg),
                    _buildNfcCard(),
                  ],
                  const SizedBox(height: KineticSpacing.lg),
                  PPButton(title: 'Fermer', variant: PPButtonVariant.ghost, onPressed: () => context.pop()),
                ],
              ),
            ),
    );
  }

  Widget _buildNfcCard() {
    switch (_nfcState) {
      case _NfcState.writing:
        return Column(
          children: [
            const Icon(Icons.nfc, size: 48, color: KineticColors.primary),
            const SizedBox(height: KineticSpacing.sm),
            Text('Approchez le tag NFC…', style: AppTheme.textStyle(KineticTypographyVariant.body)),
            Text('Posez l\'arrière de votre téléphone sur le lecteur NFC du partenaire.', textAlign: TextAlign.center, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
            const SizedBox(height: KineticSpacing.sm),
            TextButton(onPressed: _cancelNfc, child: const Text('Annuler')),
          ],
        );
      case _NfcState.success:
        return Column(
          children: [
            Text('Tag NFC écrit ✓', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.success)),
            Text('Présentez le tag au lecteur du partenaire.', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
          ],
        );
      case _NfcState.error:
        return Column(
          children: [
            Text('Écriture NFC échouée. Réessayez ou utilisez le QR.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
            const SizedBox(height: KineticSpacing.sm),
            PPButton(title: 'Réessayer NFC', variant: PPButtonVariant.secondary, onPressed: _handleNfcWrite),
          ],
        );
      case _NfcState.idle:
        return Column(
          children: [
            Text('Ou présentez via NFC si votre partenaire dispose d\'un lecteur.', textAlign: TextAlign.center, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
            const SizedBox(height: KineticSpacing.sm),
            PPButton(title: 'Écrire sur tag NFC', variant: PPButtonVariant.secondary, onPressed: _handleNfcWrite),
          ],
        );
    }
  }
}
