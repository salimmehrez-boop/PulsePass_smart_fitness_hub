import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/pass_providers.dart';

const _statusLabels = {
  'PENDING_DOCUMENTS': 'Documents en attente',
  'PENDING_PAYMENT': 'Paiement en attente',
  'CONFIRMED': 'Confirmé',
  'WAITLISTED': 'Liste d\'attente',
  'CANCELLED': 'Annulé',
};

/// Port of `apps/mobile/src/app/(tabs)/badges.tsx` ("Pass" tab — event registrations).
class PassScreen extends ConsumerWidget {
  const PassScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final registrationsAsync = ref.watch(myRegistrationsProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'PASS'),
      body: registrationsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text('Impossible de charger tes pass.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (registrations) {
          if (registrations.isEmpty) {
            return Center(
              child: Text(
                "Aucun pass pour l'instant.",
                style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
              ),
            );
          }
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(myRegistrationsProvider),
            child: ListView.separated(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              itemCount: registrations.length,
              separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
              itemBuilder: (context, i) {
                final r = registrations[i];
                final status = r['status'] as String;
                return PPCard(
                  onTap: status == 'CONFIRMED'
                      ? () => context.push('/events/${r['eventId']}/pass')
                      : () => context.push('/events/${r['eventId']}'),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              _statusLabels[status] ?? status,
                              style: AppTheme.textStyle(
                                KineticTypographyVariant.label,
                                color: status == 'CONFIRMED' ? KineticColors.primary : KineticColors.onSurfaceVariant,
                              ),
                            ),
                            if (r['bibNumber'] != null) ...[
                              const SizedBox(height: 4),
                              Text('Dossard n° ${r['bibNumber']}', style: AppTheme.textStyle(KineticTypographyVariant.title)),
                            ],
                          ],
                        ),
                      ),
                      if (status == 'CONFIRMED') const Icon(Icons.qr_code, color: KineticColors.primary)
                      else const Icon(Icons.chevron_right, color: KineticColors.onSurfaceVariant),
                    ],
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
