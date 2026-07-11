import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/wearables_providers.dart';

/// Port of `apps/mobile/src/app/strava.tsx` — Strava OAuth connect + sync.
class StravaScreen extends ConsumerStatefulWidget {
  const StravaScreen({super.key});

  @override
  ConsumerState<StravaScreen> createState() => _StravaScreenState();
}

class _StravaScreenState extends ConsumerState<StravaScreen> {
  bool _isSyncing = false;

  @override
  Widget build(BuildContext context) {
    final statusAsync = ref.watch(stravaStatusProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'STRAVA', showBack: true, onBack: () => context.pop()),
      body: statusAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(child: Text('Impossible de charger le statut Strava.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
        data: (status) {
          final connected = status['connected'] == true;
          return Padding(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                PPCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(connected ? 'Connecté' : 'Non connecté', style: AppTheme.textStyle(KineticTypographyVariant.title, color: connected ? KineticColors.success : KineticColors.onSurfaceVariant)),
                      if (status['athleteName'] != null) ...[
                        const SizedBox(height: 4),
                        Text(status['athleteName'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body)),
                      ],
                      if (status['lastSyncAt'] != null) ...[
                        const SizedBox(height: 4),
                        Text('Dernière sync : ${status['lastSyncAt']}', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: KineticSpacing.lg),
                if (!connected)
                  PPButton(
                    title: 'Connecter Strava',
                    onPressed: () async {
                      final authUrl = await ref.read(wearablesApiProvider).connectStrava();
                      await launchUrl(Uri.parse(authUrl), mode: LaunchMode.externalApplication);
                    },
                  )
                else ...[
                  PPButton(
                    title: 'Synchroniser maintenant',
                    loading: _isSyncing,
                    onPressed: () async {
                      setState(() => _isSyncing = true);
                      try {
                        await ref.read(wearablesApiProvider).syncStrava();
                        ref.invalidate(stravaStatusProvider);
                      } finally {
                        if (mounted) setState(() => _isSyncing = false);
                      }
                    },
                  ),
                  const SizedBox(height: KineticSpacing.sm),
                  PPButton(
                    title: 'Déconnecter',
                    variant: PPButtonVariant.danger,
                    onPressed: () async {
                      await ref.read(wearablesApiProvider).disconnectStrava();
                      ref.invalidate(stravaStatusProvider);
                    },
                  ),
                ],
              ],
            ),
          );
        },
      ),
    );
  }
}
