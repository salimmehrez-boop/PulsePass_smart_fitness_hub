import 'package:collection/collection.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:nfc_manager/nfc_manager.dart';

import '../../../core/providers/core_providers.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_input.dart';
import '../application/partner_providers.dart';
import '../data/partner_api.dart';

enum _ScanMode { camera, nfc, manual }

/// Port of `apps/mobile/src/app/partner/check-in.tsx` — staff QR/NFC/manual
/// scanner. `parseScanPayload` splits on the LAST `|`, matching the RN
/// `parseScan` behavior exactly.
class PartnerCheckInScreen extends ConsumerStatefulWidget {
  const PartnerCheckInScreen({super.key, this.showBack = true});

  final bool showBack;

  @override
  ConsumerState<PartnerCheckInScreen> createState() =>
      _PartnerCheckInScreenState();
}

class _PartnerCheckInScreenState extends ConsumerState<PartnerCheckInScreen> {
  _ScanMode _mode = _ScanMode.camera;
  bool _nfcSupported = false;
  bool _nfcReading = false;
  bool _scanned = false;
  bool _isSubmitting = false;
  String? _error;
  Map<String, dynamic>? _result;
  final _payloadController = TextEditingController();
  final _signatureController = TextEditingController();

  @override
  void initState() {
    super.initState();
    _checkNfc();
  }

  @override
  void dispose() {
    _payloadController.dispose();
    _signatureController.dispose();
    super.dispose();
  }

  Future<void> _checkNfc() async {
    final supported = await ref.read(nfcServiceProvider).isSupported();
    if (mounted) setState(() => _nfcSupported = supported);
  }

  Future<void> _submitCheckIn(String payload, String signature) async {
    setState(() {
      _error = null;
      _isSubmitting = true;
    });
    try {
      final result = await ref
          .read(partnerApiProvider)
          .checkIn(payload: payload, signature: signature);
      if (mounted) setState(() => _result = result);
    } catch (_) {
      setState(() => _error = 'Le check-in a échoué.');
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  void _onBarcode(BarcodeCapture capture) {
    if (_scanned) return;
    final raw = capture.barcodes.firstOrNull?.rawValue;
    if (raw == null) return;
    final parsed = parseScanPayload(raw);
    if (parsed == null) return;
    setState(() => _scanned = true);
    _submitCheckIn(parsed.payload, parsed.signature).whenComplete(() {
      if (mounted) setState(() => _scanned = false);
    });
  }

  Future<void> _handleNfcScan() async {
    setState(() => _nfcReading = true);
    try {
      await NfcManager.instance.startSession(
        onDiscovered: (tag) async {
          try {
            final ndef = Ndef.from(tag);
            final message = ndef?.cachedMessage ?? await ndef?.read();
            final record = message?.records.firstOrNull;
            final text = record != null ? _decodeNdefText(record) : null;
            await NfcManager.instance.stopSession();
            if (text != null) {
              final parsed = parseScanPayload(text);
              if (parsed != null) {
                await _submitCheckIn(parsed.payload, parsed.signature);
              }
            }
          } catch (_) {
            await NfcManager.instance.stopSession(
              errorMessage: 'Lecture NFC échouée.',
            );
          }
        },
      );
    } finally {
      if (mounted) setState(() => _nfcReading = false);
    }
  }

  String? _decodeNdefText(NdefRecord record) {
    try {
      final payload = record.payload;
      if (payload.isEmpty) return null;
      final languageCodeLength = payload[0] & 0x3F;
      return String.fromCharCodes(payload.sublist(1 + languageCodeLength));
    } catch (_) {
      return null;
    }
  }

  Future<void> _cancelNfc() async {
    await ref.read(nfcServiceProvider).cancel();
    if (mounted) setState(() => _nfcReading = false);
  }

  void _reset() {
    setState(() {
      _result = null;
      _error = null;
      _payloadController.clear();
      _signatureController.clear();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'CHECK-IN',
        showBack: widget.showBack,
        onBack: widget.showBack ? () => context.pop() : null,
      ),
      body: _result != null ? _buildResult(_result!) : _buildScanner(),
    );
  }

  Widget _buildScanner() {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(KineticSpacing.md),
          child: Row(
            children: [
              _ModeTab(
                label: 'Caméra',
                selected: _mode == _ScanMode.camera,
                onTap: () => setState(() => _mode = _ScanMode.camera),
              ),
              if (_nfcSupported)
                _ModeTab(
                  label: 'NFC',
                  selected: _mode == _ScanMode.nfc,
                  onTap: () => setState(() => _mode = _ScanMode.nfc),
                ),
              _ModeTab(
                label: 'Manuel',
                selected: _mode == _ScanMode.manual,
                onTap: () => setState(() => _mode = _ScanMode.manual),
              ),
            ],
          ),
        ),
        if (_error != null)
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: KineticSpacing.lg),
            child: Text(
              _error!,
              style: AppTheme.textStyle(
                KineticTypographyVariant.body,
                color: KineticColors.error,
              ),
            ),
          ),
        Expanded(
          child: switch (_mode) {
            _ScanMode.camera => MobileScanner(onDetect: _onBarcode),
            _ScanMode.nfc => _buildNfcPane(),
            _ScanMode.manual => _buildManualPane(),
          },
        ),
      ],
    );
  }

  Widget _buildNfcPane() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        child: _nfcReading
            ? Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  const Icon(Icons.nfc, size: 48, color: KineticColors.primary),
                  const SizedBox(height: KineticSpacing.sm),
                  Text(
                    'Approchez le tag NFC…',
                    style: AppTheme.textStyle(KineticTypographyVariant.body),
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  TextButton(
                    onPressed: _cancelNfc,
                    child: const Text('Annuler'),
                  ),
                ],
              )
            : Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    'Scanner le tag NFC du membre.',
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.body,
                      color: KineticColors.onSurfaceVariant,
                    ),
                  ),
                  const SizedBox(height: KineticSpacing.md),
                  PPButton(
                    title: 'Scanner un tag NFC',
                    onPressed: _handleNfcScan,
                  ),
                ],
              ),
      ),
    );
  }

  Widget _buildManualPane() {
    return Padding(
      padding: const EdgeInsets.all(KineticSpacing.lg),
      child: Column(
        children: [
          PPInput(controller: _payloadController, label: 'Payload'),
          const SizedBox(height: KineticSpacing.md),
          PPInput(controller: _signatureController, label: 'Signature'),
          const SizedBox(height: KineticSpacing.md),
          PPButton(
            title: 'Valider',
            loading: _isSubmitting,
            onPressed:
                _payloadController.text.isNotEmpty &&
                    _signatureController.text.isNotEmpty
                ? () => _submitCheckIn(
                    _payloadController.text,
                    _signatureController.text,
                  )
                : null,
          ),
        ],
      ),
    );
  }

  Widget _buildResult(Map<String, dynamic> result) {
    final newBadges = (result['newBadges'] as List? ?? [])
        .cast<Map<String, dynamic>>();
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.check_circle,
              size: 64,
              color: KineticColors.success,
            ),
            const SizedBox(height: KineticSpacing.md),
            Text(
              'Check-in validé ✓',
              style: AppTheme.textStyle(KineticTypographyVariant.title),
            ),
            Text(
              '${result['checkedInAt']}',
              style: AppTheme.textStyle(
                KineticTypographyVariant.caption,
                color: KineticColors.onSurfaceVariant,
              ),
            ),
            for (final badge in newBadges) ...[
              const SizedBox(height: KineticSpacing.md),
              PPCard(
                child: Text(
                  '🏅 ${badge['name']}${badge['creditReward'] != null ? ' (+${badge['creditReward']} crédits)' : ''}',
                  style: AppTheme.textStyle(KineticTypographyVariant.body),
                ),
              ),
            ],
            const SizedBox(height: KineticSpacing.lg),
            PPButton(title: 'Scanner le suivant', onPressed: _reset),
          ],
        ),
      ),
    );
  }
}

class _ModeTab extends StatelessWidget {
  const _ModeTab({
    required this.label,
    required this.selected,
    required this.onTap,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: selected,
        onSelected: (_) => onTap(),
        selectedColor: KineticColors.primary,
        labelStyle: TextStyle(
          color: selected
              ? KineticColors.onPrimary
              : KineticColors.onSurfaceVariant,
        ),
        backgroundColor: KineticColors.surfaceContainerLow,
      ),
    );
  }
}
