import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/api_exception.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/events_providers.dart';

const _sessionStatusColors = {
  'PENDING': Color(0xFFFFBB00),
  'COMPLETED': KineticColors.success,
  'SKIPPED': KineticColors.onSurfaceVariant,
};

const _sessionStatusLabels = {
  'PENDING': 'À faire',
  'COMPLETED': 'Complété',
  'SKIPPED': 'Ignoré',
};

/// Port of `apps/mobile/src/app/events/[id]/training-pack.tsx`. A 404 from
/// `GET .../training-pack` means "not subscribed yet" (shown as a promo
/// screen), not a generic error — matches the RN app's special-cased catch.
class EventTrainingPackScreen extends ConsumerStatefulWidget {
  const EventTrainingPackScreen({super.key, required this.eventId});

  final String eventId;

  @override
  ConsumerState<EventTrainingPackScreen> createState() => _EventTrainingPackScreenState();
}

class _EventTrainingPackScreenState extends ConsumerState<EventTrainingPackScreen> {
  Map<String, dynamic>? _pack;
  bool _subscribed = true;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final pack = await ref.read(eventsApiProvider).getTrainingPack(widget.eventId);
      if (mounted) setState(() => _pack = pack);
    } on ApiException catch (e) {
      if (e.status == 404) {
        if (mounted) setState(() => _subscribed = false);
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _subscribe() async {
    await ref.read(eventsApiProvider).subscribeTrainingPack(widget.eventId);
    setState(() => _subscribed = true);
    _load();
  }

  Future<void> _completeSession(String sessionId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: KineticColors.surfaceContainer,
        title: const Text('Marquer comme complété ?', style: TextStyle(color: KineticColors.onSurface)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Confirmer')),
        ],
      ),
    );
    if (confirmed == true) {
      await ref.read(eventsApiProvider).completeTrainingSession(widget.eventId, sessionId);
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: "PLAN D'ENTRAÎNEMENT", showBack: true, onBack: () => context.pop()),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: KineticColors.primary))
          : !_subscribed
              ? _buildPromo()
              : _buildPack(_pack!),
    );
  }

  Widget _buildPromo() {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.fitness_center, size: 64, color: KineticColors.primary),
            const SizedBox(height: KineticSpacing.md),
            Text('Prépare-toi !', style: AppTheme.textStyle(KineticTypographyVariant.title)),
            const SizedBox(height: KineticSpacing.sm),
            Text(
              '8 séances hebdomadaires progressives, dans les salles partenaires PulsePass, avec un badge "Bien Préparé" à débloquer.',
              textAlign: TextAlign.center,
              style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
            ),
            const SizedBox(height: KineticSpacing.lg),
            PPButton(title: 'Souscrire au pack', onPressed: _subscribe),
          ],
        ),
      ),
    );
  }

  Widget _buildPack(Map<String, dynamic> pack) {
    final sessions = (pack['sessions'] as List).cast<Map<String, dynamic>>();
    final completionPct = pack['completionPct'] as num;

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        children: [
          PPCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text('${sessions.where((s) => s['completed'] == true).length} / ${sessions.length} séances complétées', style: AppTheme.textStyle(KineticTypographyVariant.title)),
                const SizedBox(height: KineticSpacing.sm),
                LinearProgressIndicator(value: completionPct / 100, color: KineticColors.primary, backgroundColor: KineticColors.surfaceContainerHigh),
                if (completionPct >= 80) ...[
                  const SizedBox(height: KineticSpacing.sm),
                  Text('🏅 Badge « Bien Préparé » débloqué !', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.primary)),
                ],
              ],
            ),
          ),
          const SizedBox(height: KineticSpacing.lg),
          for (final s in sessions) ...[
            PPCard(
              onTap: s['status'] == 'PENDING' ? () => _completeSession(s['id'] as String) : null,
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(s['title'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body)),
                        if (s['scheduledAt'] != null)
                          Text(s['scheduledAt'] as String, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
                      ],
                    ),
                  ),
                  Text(
                    _sessionStatusLabels[s['status']] ?? s['status'] as String,
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.caption,
                      color: _sessionStatusColors[s['status']] ?? KineticColors.onSurfaceVariant,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: KineticSpacing.sm),
          ],
        ],
      ),
    );
  }
}
