import 'dart:io' show Platform;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/wearables_providers.dart';
import '../data/wearables_api.dart';

/// Port of `apps/mobile/src/app/wearables.tsx`. The RN app connects
/// Apple Health / Health Connect via platform-specific SDKs; here both run
/// through the unified `health` package (Phase 7 gates the native provider
/// to whichever platform actually supports it, matching the RN `Platform.OS`
/// branch). Garmin/Fitbit stay server-side-OAuth stubs (unimplemented in
/// both apps — flagged in AGENTS.md).
class WearablesScreen extends ConsumerWidget {
  const WearablesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final wearablesAsync = ref.watch(connectedWearablesProvider);
    final healthScoreAsync = ref.watch(healthScoreProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'OBJETS CONNECTÉS', showBack: true, onBack: () => context.pop()),
      body: ListView(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        children: [
          healthScoreAsync.when(
            loading: () => const SizedBox.shrink(),
            error: (e, st) => const SizedBox.shrink(),
            data: (score) => PPCard(
              child: Column(
                children: [
                  Text('SCORE SANTÉ', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
                  const SizedBox(height: KineticSpacing.sm),
                  SizedBox(
                    width: 120,
                    height: 120,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        CircularProgressIndicator(
                          value: (score['score'] as num) / (score['maxScore'] as num),
                          strokeWidth: 8,
                          backgroundColor: KineticColors.surfaceContainerHigh,
                          color: KineticColors.primary,
                        ),
                        Text('${score['score']}', style: AppTheme.textStyle(KineticTypographyVariant.headline, color: KineticColors.primary)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: KineticSpacing.lg),
          Text('PROVIDERS', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
          const SizedBox(height: KineticSpacing.sm),
          if (!kIsWeb && Platform.isIOS)
            _ProviderTile(provider: 'APPLE_HEALTH', wearablesAsync: wearablesAsync)
          else if (!kIsWeb && Platform.isAndroid)
            _ProviderTile(provider: 'GOOGLE_HEALTH_CONNECT', wearablesAsync: wearablesAsync),
          const SizedBox(height: KineticSpacing.sm),
          _ProviderTile(provider: 'GARMIN', wearablesAsync: wearablesAsync, disabled: true),
          const SizedBox(height: KineticSpacing.sm),
          _ProviderTile(provider: 'FITBIT', wearablesAsync: wearablesAsync, disabled: true),
          const SizedBox(height: KineticSpacing.lg),
          PPCard(
            onTap: () => context.push('/strava'),
            child: Row(
              children: [
                const Icon(Icons.directions_run, color: KineticColors.primary),
                const SizedBox(width: KineticSpacing.md),
                Expanded(child: Text('Strava', style: AppTheme.textStyle(KineticTypographyVariant.body))),
                const Icon(Icons.chevron_right, color: KineticColors.onSurfaceVariant),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _ProviderTile extends ConsumerWidget {
  const _ProviderTile({required this.provider, required this.wearablesAsync, this.disabled = false});

  final String provider;
  final AsyncValue<List<Map<String, dynamic>>> wearablesAsync;
  final bool disabled;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final connection = wearablesAsync.valueOrNull?.firstWhere(
      (w) => w['provider'] == provider,
      orElse: () => {'connected': false},
    );
    final connected = connection?['connected'] == true;

    return PPCard(
      child: Row(
        children: [
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(wearableProviderLabels[provider] ?? provider, style: AppTheme.textStyle(KineticTypographyVariant.body)),
                if (disabled)
                  Text('Bientôt disponible', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
              ],
            ),
          ),
          Switch(
            value: connected,
            onChanged: disabled
                ? null
                : (v) async {
                    final service = ref.read(healthServiceProvider);
                    if (v) {
                      final granted = await service.requestPermissions();
                      if (!granted) return;
                      await ref.read(wearablesApiProvider).connectWearable(provider);
                    } else {
                      await ref.read(wearablesApiProvider).disconnectWearable(provider);
                    }
                    ref.invalidate(connectedWearablesProvider);
                  },
            activeThumbColor: KineticColors.primary,
          ),
        ],
      ),
    );
  }
}
