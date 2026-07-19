import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../../shared/widgets/pp_selectable_option.dart';
import '../application/partner_providers.dart';
import '../data/partner_api.dart';

const _statusColors = {
  'OPEN': KineticColors.success,
  'FULL': Color(0xFFFFBB00),
  'CANCELLED': KineticColors.error,
};
const _statusLabels = {
  'OPEN': 'Ouvert',
  'FULL': 'Complet',
  'CANCELLED': 'Annulé',
};

/// Port of `apps/mobile/src/app/partner/slots.tsx`. Only create + cancel are
/// wired (no edit UI, though `updatePartnerSlot` exists server-side) — matches
/// the RN app.
class PartnerSlotsScreen extends ConsumerWidget {
  const PartnerSlotsScreen({super.key, this.showBack = true});

  final bool showBack;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final slotsAsync = ref.watch(partnerSlotsProvider);
    final facilitiesAsync = ref.watch(partnerFacilitiesProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'CRÉNEAUX',
        showBack: showBack,
        onBack: showBack ? () => context.pop() : null,
      ),
      floatingActionButton: FloatingActionButton(
        backgroundColor: KineticColors.primary,
        onPressed: () =>
            _openCreateSheet(context, ref, facilitiesAsync.valueOrNull ?? []),
        child: const Icon(Icons.add, color: KineticColors.onPrimary),
      ),
      body: slotsAsync.when(
        loading: () => const Center(
          child: CircularProgressIndicator(color: KineticColors.primary),
        ),
        error: (e, st) => Center(
          child: Text(
            'Impossible de charger les créneaux.',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
        data: (slots) {
          if (slots.isEmpty) {
            return Center(
              child: Text(
                'Aucun créneau.',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.body,
                  color: KineticColors.onSurfaceVariant,
                ),
              ),
            );
          }
          return ListView.separated(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            itemCount: slots.length,
            separatorBuilder: (_, _) =>
                const SizedBox(height: KineticSpacing.sm),
            itemBuilder: (context, i) {
              final s = slots[i];
              return PPCard(
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(
                                partnerActivityLabels[s['activityType']] ??
                                    s['activityType'] as String,
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.label,
                                  color: KineticColors.primary,
                                ),
                              ),
                              const SizedBox(width: 8),
                              Text(
                                _statusLabels[s['status']] ??
                                    s['status'] as String,
                                style: AppTheme.textStyle(
                                  KineticTypographyVariant.caption,
                                  color: _statusColors[s['status']],
                                ),
                              ),
                            ],
                          ),
                          Text(
                            s['facilityName'] as String,
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.body,
                            ),
                          ),
                          Text(
                            '${s['startAt']} — ${s['endAt']}',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                              color: KineticColors.onSurfaceVariant,
                            ),
                          ),
                          Text(
                            '${s['currentBookings']}/${s['capacity']} places · Employé ${s['creditCost']} CR · Net salle ${s['gymPayoutMad'] ?? s['creditCost']} MAD',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                              color: KineticColors.onSurfaceVariant,
                            ),
                          ),
                        ],
                      ),
                    ),
                    if (s['status'] != 'CANCELLED')
                      TextButton(
                        onPressed: () async {
                          await ref
                              .read(partnerApiProvider)
                              .cancelSlot(s['id'] as String);
                          ref.invalidate(partnerSlotsProvider);
                        },
                        child: const Text('Annuler'),
                      ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }

  Future<void> _openCreateSheet(
    BuildContext context,
    WidgetRef ref,
    List<Map<String, dynamic>> facilities,
  ) async {
    if (facilities.isEmpty) return;
    String facilityId = facilities.first['id'] as String;
    String activityType = partnerActivityTypes.first;
    final startAt = TextEditingController();
    final endAt = TextEditingController();
    final capacity = TextEditingController(text: '10');
    final creditCost = TextEditingController(text: '30');
    final gymPayoutMad = TextEditingController(text: '30');
    String? error;

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: KineticColors.surfaceContainer,
      builder: (context) => StatefulBuilder(
        builder: (context, setSheetState) => Padding(
          padding: EdgeInsets.only(
            left: KineticSpacing.lg,
            right: KineticSpacing.lg,
            top: KineticSpacing.lg,
            bottom:
                MediaQuery.of(context).viewInsets.bottom + KineticSpacing.lg,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Nouveau créneau',
                  style: AppTheme.textStyle(KineticTypographyVariant.title),
                ),
                const SizedBox(height: KineticSpacing.md),
                Text(
                  'Salle',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.label,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: KineticSpacing.sm),
                for (final f in facilities) ...[
                  PPSelectableOption(
                    label: f['name'] as String,
                    selected: facilityId == f['id'],
                    onTap: () =>
                        setSheetState(() => facilityId = f['id'] as String),
                  ),
                  const SizedBox(height: KineticSpacing.xs),
                ],
                const SizedBox(height: KineticSpacing.md),
                Text(
                  'Activité',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.label,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: KineticSpacing.sm),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final a in partnerActivityTypes)
                      ChoiceChip(
                        label: Text(partnerActivityLabels[a]!),
                        selected: activityType == a,
                        onSelected: (_) =>
                            setSheetState(() => activityType = a),
                        selectedColor: KineticColors.primary,
                        labelStyle: TextStyle(
                          color: activityType == a
                              ? KineticColors.onPrimary
                              : KineticColors.onSurfaceVariant,
                        ),
                        backgroundColor: KineticColors.surfaceContainerLow,
                      ),
                  ],
                ),
                const SizedBox(height: KineticSpacing.md),
                PPInput(
                  controller: startAt,
                  label: 'Début',
                  placeholder: 'AAAA-MM-JJTHH:MM',
                ),
                const SizedBox(height: KineticSpacing.md),
                PPInput(
                  controller: endAt,
                  label: 'Fin',
                  placeholder: 'AAAA-MM-JJTHH:MM',
                ),
                const SizedBox(height: KineticSpacing.md),
                PPInput(
                  controller: capacity,
                  label: 'Capacité',
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: KineticSpacing.md),
                PPInput(
                  controller: creditCost,
                  label: 'Prix employé (crédits)',
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: KineticSpacing.md),
                PPInput(
                  controller: gymPayoutMad,
                  label: 'Prix net salle (MAD)',
                  keyboardType: TextInputType.number,
                ),
                const SizedBox(height: KineticSpacing.xs),
                Text(
                  'Repère pilote recommandé : 25–35 MAD pour un créneau ouvert.',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.caption,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                if (error != null) ...[
                  const SizedBox(height: KineticSpacing.sm),
                  Text(
                    error!,
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.body,
                      color: KineticColors.error,
                    ),
                  ),
                ],
                const SizedBox(height: KineticSpacing.lg),
                PPButton(
                  title: 'Créer',
                  onPressed: () async {
                    final start = DateTime.tryParse(startAt.text);
                    final end = DateTime.tryParse(endAt.text);
                    if (start == null || end == null) {
                      setSheetState(() => error = 'Dates invalides.');
                      return;
                    }
                    try {
                      await ref.read(partnerApiProvider).createSlot({
                        'facilityId': facilityId,
                        'activityType': activityType,
                        'startAt': start.toUtc().toIso8601String(),
                        'endAt': end.toUtc().toIso8601String(),
                        'capacity': int.tryParse(capacity.text) ?? 10,
                        'creditCost': int.tryParse(creditCost.text) ?? 1,
                        'gymPayoutMad': int.tryParse(gymPayoutMad.text) ?? 30,
                      });
                      ref.invalidate(partnerSlotsProvider);
                      if (context.mounted) Navigator.pop(context);
                    } catch (_) {
                      setSheetState(
                        () => error = 'Impossible de créer le créneau.',
                      );
                    }
                  },
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
