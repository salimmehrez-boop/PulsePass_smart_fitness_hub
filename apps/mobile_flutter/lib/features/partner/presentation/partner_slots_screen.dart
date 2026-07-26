import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/adaptive_confirm_dialog.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_input.dart';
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

class PartnerSlotsScreen extends ConsumerWidget {
  const PartnerSlotsScreen({super.key, this.showBack = true});

  final bool showBack;

  String _twoDigits(int value) => value.toString().padLeft(2, '0');

  String _formatDateTime(DateTime value) {
    final local = value.toLocal();
    return '${_twoDigits(local.day)}/${_twoDigits(local.month)}/${local.year} '
        'à ${_twoDigits(local.hour)}:${_twoDigits(local.minute)}';
  }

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
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: KineticColors.primary,
        onPressed: () => _openSlotSheet(
          context,
          ref,
          facilitiesAsync.valueOrNull ?? [],
        ),
        icon: const Icon(Icons.add, color: KineticColors.onPrimary),
        label: const Text(
          'OUVRIR UN CRÉNEAU',
          style: TextStyle(color: KineticColors.onPrimary),
        ),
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
          final now = DateTime.now();
          final visibleSlots = slots.where((slot) {
            final startAt = DateTime.tryParse(slot['startAt'] as String? ?? '');
            return startAt != null && startAt.isAfter(now);
          }).toList();
          if (visibleSlots.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsets.all(KineticSpacing.lg),
                child: Text(
                  'Aucun créneau à venir. Utilisez le bouton ci-dessous pour '
                  'ouvrir vos disponibilités PulsePass.',
                  textAlign: TextAlign.center,
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.body,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
              ),
            );
          }
          return RefreshIndicator(
            onRefresh: () => ref.refresh(partnerSlotsProvider.future),
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(
                KineticSpacing.lg,
                KineticSpacing.lg,
                KineticSpacing.lg,
                96,
              ),
              itemCount: visibleSlots.length,
              separatorBuilder: (_, _) =>
                  const SizedBox(height: KineticSpacing.sm),
              itemBuilder: (context, i) {
                final slot = visibleSlots[i];
                final isCancelled = slot['status'] == 'CANCELLED';
                final start = DateTime.parse(slot['startAt'] as String);
                final end = DateTime.parse(slot['endAt'] as String);
                return PPCard(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Expanded(
                            child: Text(
                              partnerActivityLabels[slot['activityType']] ??
                                  slot['activityType'] as String,
                              style: AppTheme.textStyle(
                                KineticTypographyVariant.label,
                                color: KineticColors.primary,
                              ),
                            ),
                          ),
                          Text(
                            _statusLabels[slot['status']] ??
                                slot['status'] as String,
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.caption,
                              color: _statusColors[slot['status']],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: KineticSpacing.xs),
                      Text(
                        '${_formatDateTime(start)} — '
                        '${_twoDigits(end.toLocal().hour)}:'
                        '${_twoDigits(end.toLocal().minute)}',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.body,
                        ),
                      ),
                      const SizedBox(height: KineticSpacing.xs),
                      Text(
                        '${slot['currentBookings']}/${slot['capacity']} places'
                        ' · Employé ${slot['creditCost']} CR'
                        ' · Net salle ${slot['gymPayoutMad'] ?? slot['creditCost']} MAD',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.caption,
                          color: KineticColors.onSurfaceVariant,
                        ),
                      ),
                      if (!isCancelled) ...[
                        const SizedBox(height: KineticSpacing.sm),
                        Row(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            TextButton.icon(
                              onPressed: () => _openSlotSheet(
                                context,
                                ref,
                                facilitiesAsync.valueOrNull ?? [],
                                slot: slot,
                              ),
                              icon: const Icon(Icons.edit_outlined, size: 18),
                              label: const Text('Modifier'),
                            ),
                            TextButton.icon(
                              onPressed: () =>
                                  _cancelSlot(context, ref, slot),
                              icon: const Icon(
                                Icons.event_busy_outlined,
                                size: 18,
                                color: KineticColors.error,
                              ),
                              label: const Text(
                                'Annuler',
                                style: TextStyle(color: KineticColors.error),
                              ),
                            ),
                          ],
                        ),
                      ],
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

  Future<void> _cancelSlot(
    BuildContext context,
    WidgetRef ref,
    Map<String, dynamic> slot,
  ) async {
    final confirmed = await showAdaptiveConfirmDialog(
      context,
      title: 'Annuler ce créneau ?',
      message:
          '${partnerActivityLabels[slot['activityType']] ?? slot['activityType']} '
          'du ${_formatDateTime(DateTime.parse(slot['startAt'] as String))}.',
      confirmLabel: 'Annuler le créneau',
    );
    if (!confirmed || !context.mounted) return;

    try {
      await ref.read(partnerApiProvider).cancelSlot(slot['id'] as String);
      ref.invalidate(partnerSlotsProvider);
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Créneau annulé.')),
        );
      }
    } catch (_) {
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Impossible d’annuler ce créneau.'),
            backgroundColor: KineticColors.error,
          ),
        );
      }
    }
  }

  Future<DateTime?> _pickDateTime(
    BuildContext context,
    DateTime initial,
  ) async {
    final date = await showDatePicker(
      context: context,
      initialDate: initial,
      firstDate: DateTime.now(),
      lastDate: DateTime.now().add(const Duration(days: 365)),
    );
    if (date == null || !context.mounted) return null;

    final time = await showTimePicker(
      context: context,
      initialTime: TimeOfDay.fromDateTime(initial),
    );
    if (time == null) return null;
    return DateTime(date.year, date.month, date.day, time.hour, time.minute);
  }

  Widget _dateTimeField({
    required String label,
    required DateTime value,
    required VoidCallback onTap,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          label,
          style: AppTheme.textStyle(
            KineticTypographyVariant.label,
            color: KineticColors.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: KineticSpacing.xs),
        InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(KineticRadius.md),
          child: Container(
            width: double.infinity,
            padding: const EdgeInsets.all(KineticSpacing.md),
            decoration: BoxDecoration(
              color: KineticColors.surfaceContainerLow,
              border: Border.all(color: KineticColors.surfaceContainerHigh),
              borderRadius: BorderRadius.circular(KineticRadius.md),
            ),
            child: Row(
              children: [
                const Icon(
                  Icons.calendar_month_outlined,
                  color: KineticColors.primary,
                ),
                const SizedBox(width: KineticSpacing.sm),
                Text(
                  _formatDateTime(value),
                  style: AppTheme.textStyle(KineticTypographyVariant.body),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Future<void> _openSlotSheet(
    BuildContext parentContext,
    WidgetRef ref,
    List<Map<String, dynamic>> facilities, {
    Map<String, dynamic>? slot,
  }) async {
    if (facilities.isEmpty) {
      ScaffoldMessenger.of(parentContext).showSnackBar(
        const SnackBar(content: Text('Aucune salle associée à ce compte.')),
      );
      return;
    }

    final isEditing = slot != null;
    final now = DateTime.now();
    final defaultStart = DateTime(
      now.year,
      now.month,
      now.day + 1,
      now.hour + 1,
    );
    var startAt = isEditing
        ? DateTime.parse(slot['startAt'] as String).toLocal()
        : defaultStart;
    var endAt = isEditing
        ? DateTime.parse(slot['endAt'] as String).toLocal()
        : defaultStart.add(const Duration(minutes: 90));
    var activityType = isEditing
        ? slot['activityType'] as String
        : partnerActivityTypes.first;
    final capacity = TextEditingController(
      text: isEditing ? '${slot['capacity']}' : '10',
    );
    final creditCost = TextEditingController(
      text: isEditing ? '${slot['creditCost']}' : '30',
    );
    final gymPayoutMad = TextEditingController(
      text: isEditing
          ? '${slot['gymPayoutMad'] ?? slot['creditCost']}'
          : '30',
    );
    String? error;
    var saving = false;

    final saved = await showModalBottomSheet<bool>(
      context: parentContext,
      isScrollControlled: true,
      backgroundColor: KineticColors.surfaceContainer,
      builder: (sheetContext) => StatefulBuilder(
        builder: (sheetContext, setSheetState) => Padding(
          padding: EdgeInsets.only(
            left: KineticSpacing.lg,
            right: KineticSpacing.lg,
            top: KineticSpacing.lg,
            bottom:
                MediaQuery.of(sheetContext).viewInsets.bottom +
                KineticSpacing.lg,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  isEditing ? 'Modifier le créneau' : 'Ouvrir un créneau',
                  style: AppTheme.textStyle(KineticTypographyVariant.title),
                ),
                const SizedBox(height: KineticSpacing.xs),
                Text(
                  facilities.first['name'] as String,
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.body,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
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
                    for (final activity in partnerActivityTypes)
                      ChoiceChip(
                        label: Text(partnerActivityLabels[activity]!),
                        selected: activityType == activity,
                        onSelected: (_) =>
                            setSheetState(() => activityType = activity),
                        selectedColor: KineticColors.primary,
                        labelStyle: TextStyle(
                          color: activityType == activity
                              ? KineticColors.onPrimary
                              : KineticColors.onSurfaceVariant,
                        ),
                        backgroundColor: KineticColors.surfaceContainerLow,
                      ),
                  ],
                ),
                const SizedBox(height: KineticSpacing.md),
                _dateTimeField(
                  label: 'Début',
                  value: startAt,
                  onTap: () async {
                    final value = await _pickDateTime(sheetContext, startAt);
                    if (value != null) {
                      setSheetState(() {
                        final duration = endAt.difference(startAt);
                        startAt = value;
                        endAt = value.add(duration);
                      });
                    }
                  },
                ),
                const SizedBox(height: KineticSpacing.md),
                _dateTimeField(
                  label: 'Fin',
                  value: endAt,
                  onTap: () async {
                    final value = await _pickDateTime(sheetContext, endAt);
                    if (value != null) {
                      setSheetState(() => endAt = value);
                    }
                  },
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
                  title: isEditing
                      ? 'Enregistrer les modifications'
                      : 'Ouvrir le créneau',
                  loading: saving,
                  onPressed: saving
                      ? null
                      : () async {
                          final parsedCapacity = int.tryParse(capacity.text);
                          final parsedCredits = int.tryParse(creditCost.text);
                          final parsedPayout = int.tryParse(
                            gymPayoutMad.text,
                          );
                          final bookings =
                              slot?['currentBookings'] as int? ?? 0;
                          if (!endAt.isAfter(startAt)) {
                            setSheetState(
                              () => error =
                                  'La fin doit être postérieure au début.',
                            );
                            return;
                          }
                          if (parsedCapacity == null ||
                              parsedCapacity <= 0 ||
                              parsedCapacity < bookings ||
                              parsedCredits == null ||
                              parsedCredits <= 0 ||
                              parsedPayout == null ||
                              parsedPayout <= 0) {
                            setSheetState(
                              () => error =
                                  'Vérifiez la capacité et les montants saisis.',
                            );
                            return;
                          }
                          setSheetState(() {
                            saving = true;
                            error = null;
                          });
                          final input = <String, dynamic>{
                            'activityType': activityType,
                            'startAt': startAt.toUtc().toIso8601String(),
                            'endAt': endAt.toUtc().toIso8601String(),
                            'capacity': parsedCapacity,
                            'creditCost': parsedCredits,
                            'gymPayoutMad': parsedPayout,
                          };
                          try {
                            if (isEditing) {
                              await ref
                                  .read(partnerApiProvider)
                                  .updateSlot(slot['id'] as String, input);
                            } else {
                              await ref.read(partnerApiProvider).createSlot({
                                'facilityId':
                                    facilities.first['id'] as String,
                                ...input,
                              });
                            }
                            ref.invalidate(partnerSlotsProvider);
                            if (sheetContext.mounted) {
                              Navigator.pop(sheetContext, true);
                            }
                          } catch (_) {
                            setSheetState(() {
                              saving = false;
                              error = isEditing
                                  ? 'Impossible de modifier le créneau.'
                                  : 'Impossible d’ouvrir le créneau.';
                            });
                          }
                        },
                ),
              ],
            ),
          ),
        ),
      ),
    );

    capacity.dispose();
    creditCost.dispose();
    gymPayoutMad.dispose();
    if (saved == true && parentContext.mounted) {
      ScaffoldMessenger.of(parentContext).showSnackBar(
        SnackBar(
          content: Text(
            isEditing ? 'Créneau mis à jour.' : 'Créneau ouvert.',
          ),
        ),
      );
    }
  }
}
