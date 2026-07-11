import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../core/providers/network_status_provider.dart';
import '../../core/theme/tokens.dart';

/// Port of `apps/mobile/src/components/OfflineBanner.tsx`.
class PPOfflineBanner extends ConsumerWidget {
  const PPOfflineBanner({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isOffline = ref.watch(isOfflineProvider).valueOrNull ?? false;

    if (!isOffline) return const SizedBox.shrink();

    return Container(
      width: double.infinity,
      color: KineticColors.error,
      padding: const EdgeInsets.symmetric(
        horizontal: KineticSpacing.md,
        vertical: KineticSpacing.sm,
      ),
      child: const Text(
        'Mode hors ligne — certaines données peuvent ne pas être à jour.',
        textAlign: TextAlign.center,
        style: TextStyle(color: KineticColors.onError, fontFamily: KineticFonts.body, fontSize: 12),
      ),
    );
  }
}
