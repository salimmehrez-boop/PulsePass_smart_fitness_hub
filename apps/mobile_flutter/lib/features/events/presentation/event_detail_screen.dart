import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/events_providers.dart';
import '../domain/event_types.dart';

/// Port of `apps/mobile/src/app/events/[id]/index.tsx`. Full map rendering
/// (Marker/Polyline over `routeGeoJson`) is deferred to Phase 6 alongside
/// `google_maps_flutter` — this shows the address with an "open in maps"
/// fallback, matching what the RN `MapView` degrades to without a configured key.
class EventDetailScreen extends ConsumerWidget {
  const EventDetailScreen({super.key, required this.eventId});

  final String eventId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final eventAsync = ref.watch(eventProvider(eventId));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'ÉVÉNEMENT',
        showBack: true,
        onBack: () => context.pop(),
        rightIcon: Icons.share,
        onRightAction: () async {
          final event = eventAsync.valueOrNull;
          if (event == null) return;
          await Share.share('${event['title']} — ${event['address']}');
        },
      ),
      body: eventAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text("Impossible de charger l'événement.", style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (event) {
          final placesLeft = (event['capacity'] as int) - (event['currentRegistrations'] as int);
          final isFull = placesLeft <= 0;

          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(eventProvider(eventId)),
            child: ListView(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              children: [
                Text(
                  eventCategoryLabels[event['category']] ?? event['category'] as String,
                  style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary),
                ),
                const SizedBox(height: KineticSpacing.sm),
                Text(event['title'] as String, style: AppTheme.textStyle(KineticTypographyVariant.headline)),
                const SizedBox(height: KineticSpacing.xs),
                Text(event['startAt'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
                const SizedBox(height: KineticSpacing.md),
                InkWell(
                  onTap: () => launchUrl(
                    Uri.parse('https://maps.google.com/?q=${event['latitude']},${event['longitude']}'),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.place, size: 16, color: KineticColors.primary),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          event['address'] as String,
                          style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.primary),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: KineticSpacing.lg),
                Row(
                  children: [
                    Expanded(child: _BentoStat(label: 'Niveau', value: eventLevelLabels[event['level']] ?? event['level'] as String)),
                    const SizedBox(width: KineticSpacing.sm),
                    Expanded(child: _BentoStat(label: 'Capacité', value: '${event['currentRegistrations']}/${event['capacity']}')),
                    const SizedBox(width: KineticSpacing.sm),
                    Expanded(child: _BentoStat(label: 'Prix', value: formatPriceCentimes(event['price'] as num))),
                  ],
                ),
                const SizedBox(height: KineticSpacing.lg),
                PPCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('À propos', style: AppTheme.textStyle(KineticTypographyVariant.title)),
                      const SizedBox(height: KineticSpacing.xs),
                      Text(event['description'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body)),
                      if (event['requiresMedical'] == true) ...[
                        const SizedBox(height: KineticSpacing.sm),
                        Text(
                          '⚠ Certificat médical requis',
                          style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.warning),
                        ),
                      ],
                    ],
                  ),
                ),
                const SizedBox(height: KineticSpacing.lg),
                Row(
                  children: [
                    Expanded(
                      child: PPButton(
                        title: 'Mur communautaire',
                        variant: PPButtonVariant.secondary,
                        onPressed: () => context.push('/events/$eventId/wall'),
                      ),
                    ),
                    const SizedBox(width: KineticSpacing.sm),
                    Expanded(
                      child: PPButton(
                        title: 'Covoiturage',
                        variant: PPButtonVariant.secondary,
                        onPressed: () => context.push('/events/$eventId/carpool'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: KineticSpacing.sm),
                PPButton(
                  title: "Plan d'entraînement",
                  variant: PPButtonVariant.secondary,
                  onPressed: () => context.push('/events/$eventId/training-pack'),
                ),
                const SizedBox(height: KineticSpacing.lg),
                PPButton(
                  title: isFull ? "REJOINDRE LA LISTE D'ATTENTE" : "S'INSCRIRE MAINTENANT",
                  onPressed: () => context.push('/events/$eventId/register'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _BentoStat extends StatelessWidget {
  const _BentoStat({required this.label, required this.value});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return PPCard(
      child: Column(
        children: [
          Text(value, style: AppTheme.textStyle(KineticTypographyVariant.title, color: KineticColors.primary), textAlign: TextAlign.center),
          Text(label, style: AppTheme.textStyle(KineticTypographyVariant.caption), textAlign: TextAlign.center),
        ],
      ),
    );
  }
}
