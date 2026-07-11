import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:qr_flutter/qr_flutter.dart';
import 'package:share_plus/share_plus.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../application/events_providers.dart';

const _qrRefreshSeconds = 30;

/// Port of `apps/mobile/src/app/events/[id]/pass.tsx` — QR-only (no NFC,
/// unlike `access-pass/[id].tsx` in Phase 6), 30s countdown auto-refresh.
class EventPassScreen extends ConsumerStatefulWidget {
  const EventPassScreen({super.key, required this.eventId});

  final String eventId;

  @override
  ConsumerState<EventPassScreen> createState() => _EventPassScreenState();
}

class _EventPassScreenState extends ConsumerState<EventPassScreen> {
  Map<String, dynamic>? _pass;
  bool _refreshing = false;
  int _remaining = _qrRefreshSeconds;
  Timer? _ticker;
  DateTime _fetchedAt = DateTime.now();

  @override
  void initState() {
    super.initState();
    _fetchPass();
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) => _tick());
  }

  @override
  void dispose() {
    _ticker?.cancel();
    super.dispose();
  }

  void _tick() {
    final elapsed = DateTime.now().difference(_fetchedAt).inSeconds;
    final remaining = (_qrRefreshSeconds - elapsed).clamp(0, _qrRefreshSeconds);
    if (!mounted) return;
    setState(() => _remaining = remaining);
    if (remaining == 0) _fetchPass(refresh: true);
  }

  Future<void> _fetchPass({bool refresh = false}) async {
    if (refresh) setState(() => _refreshing = true);
    try {
      final pass = await ref.read(eventsApiProvider).getMyPass(widget.eventId);
      if (!mounted) return;
      setState(() {
        _pass = pass;
        _fetchedAt = DateTime.now();
        _remaining = _qrRefreshSeconds;
      });
    } finally {
      if (mounted) setState(() => _refreshing = false);
    }
  }

  Color get _countdownColor {
    if (_remaining <= 5) return KineticColors.error;
    if (_remaining <= 15) return const Color(0xFFFFAA00);
    return KineticColors.primary;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'MON PASS',
        showBack: true,
        onBack: () => context.pop(),
        rightIcon: Icons.share,
        onRightAction: _pass == null
            ? null
            : () {
                final event = _pass!['event'] as Map<String, dynamic>;
                Share.share('${event['title']} — ${event['address']}');
              },
      ),
      body: _pass == null
          ? const Center(child: CircularProgressIndicator(color: KineticColors.primary))
          : Center(
              child: Padding(
                padding: const EdgeInsets.all(KineticSpacing.lg),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text((_pass!['event'] as Map)['title'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
                    const SizedBox(height: KineticSpacing.lg),
                    Container(
                      padding: const EdgeInsets.all(KineticSpacing.lg),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(KineticRadius.lg)),
                      child: Stack(
                        alignment: Alignment.center,
                        children: [
                          QrImageView(data: _pass!['qrPayload'] as String, size: 200),
                          if (_refreshing)
                            Container(
                              width: 200,
                              height: 200,
                              color: Colors.white.withValues(alpha: 0.7),
                              child: const CircularProgressIndicator(color: KineticColors.primary),
                            ),
                        ],
                      ),
                    ),
                    const SizedBox(height: KineticSpacing.md),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'Rafraîchi dans ${_remaining}s',
                          style: AppTheme.textStyle(KineticTypographyVariant.label, color: _countdownColor),
                        ),
                        IconButton(
                          icon: const Icon(Icons.refresh, color: KineticColors.onSurfaceVariant, size: 20),
                          onPressed: () => _fetchPass(refresh: true),
                        ),
                      ],
                    ),
                    const SizedBox(height: KineticSpacing.md),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                      decoration: BoxDecoration(
                        color: (_pass!['registration'] as Map)['checkedInAt'] != null
                            ? KineticColors.primary
                            : KineticColors.surfaceContainerHigh,
                        borderRadius: BorderRadius.circular(KineticRadius.full),
                      ),
                      child: Text(
                        (_pass!['registration'] as Map)['checkedInAt'] != null ? 'SCANNÉ' : 'VALIDE',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.label,
                          color: (_pass!['registration'] as Map)['checkedInAt'] != null
                              ? KineticColors.onPrimary
                              : KineticColors.onSurface,
                        ).copyWith(fontSize: 11),
                      ),
                    ),
                  ],
                ),
              ),
            ),
    );
  }
}
