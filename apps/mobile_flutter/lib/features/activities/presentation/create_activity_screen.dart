import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../../shared/widgets/pp_onboarding_header.dart';
import '../../../shared/widgets/pp_selectable_option.dart';
import '../application/activity_detail_providers.dart';
import '../domain/activity_types.dart';

/// Port of `apps/mobile/src/app/activities/create.tsx` (4-step wizard:
/// type -> details -> location -> settings).
class CreateActivityScreen extends ConsumerStatefulWidget {
  const CreateActivityScreen({super.key});

  @override
  ConsumerState<CreateActivityScreen> createState() => _CreateActivityScreenState();
}

class _CreateActivityScreenState extends ConsumerState<CreateActivityScreen> {
  int _step = 0;
  String? _activityType;
  final _customLabel = TextEditingController();
  final _title = TextEditingController();
  final _description = TextEditingController();
  DateTime _date = DateTime.now().add(const Duration(days: 1));
  TimeOfDay _time = const TimeOfDay(hour: 18, minute: 0);
  TimeOfDay? _endTime;
  final _address = TextEditingController();
  final _maxParticipants = TextEditingController();
  String _visibility = 'FRIENDS';
  bool _isSubmitting = false;
  String? _error;

  @override
  void dispose() {
    _customLabel.dispose();
    _title.dispose();
    _description.dispose();
    _address.dispose();
    _maxParticipants.dispose();
    super.dispose();
  }

  bool get _canContinueStep0 => _activityType != null && (_activityType != 'OTHER' || _customLabel.text.isNotEmpty);
  bool get _canContinueStep1 => _title.text.isNotEmpty;

  DateTime _combine(DateTime date, TimeOfDay time) =>
      DateTime(date.year, date.month, date.day, time.hour, time.minute);

  Future<void> _submit() async {
    setState(() {
      _error = null;
      _isSubmitting = true;
    });
    try {
      final startAt = _combine(_date, _time).toUtc().toIso8601String();
      final endAt = _endTime != null ? _combine(_date, _endTime!).toUtc().toIso8601String() : null;

      final activity = await ref.read(activityDetailApiProvider).createActivity({
        'activityType': _activityType,
        if (_activityType == 'OTHER') 'customActivityLabel': _customLabel.text,
        'title': _title.text,
        if (_description.text.isNotEmpty) 'description': _description.text,
        'startAt': startAt,
        'endAt': ?endAt,
        if (_address.text.isNotEmpty) 'address': _address.text,
        if (_maxParticipants.text.isNotEmpty) 'maxParticipants': int.tryParse(_maxParticipants.text),
        'visibility': _visibility,
      });
      if (mounted) context.pushReplacement('/activities/${activity['id']}');
    } catch (_) {
      setState(() => _error = "Impossible de créer l'activité. Réessaie.");
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              PPOnboardingHeader(
                step: _step + 1,
                totalSteps: 4,
                icon: const [Icons.sports, Icons.edit_note, Icons.place, Icons.tune][_step],
                title: const ['Type', 'Détails', 'Lieu', 'Réglages'][_step],
              ),
              const SizedBox(height: KineticSpacing.lg),
              Expanded(child: SingleChildScrollView(child: _buildStep())),
              if (_error != null) ...[
                const SizedBox(height: KineticSpacing.sm),
                Text(_error!, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
              ],
              const SizedBox(height: KineticSpacing.md),
              Row(
                children: [
                  if (_step > 0)
                    Expanded(
                      child: PPButton(
                        title: 'Retour',
                        variant: PPButtonVariant.ghost,
                        onPressed: () => setState(() => _step--),
                      ),
                    ),
                  if (_step > 0) const SizedBox(width: KineticSpacing.sm),
                  Expanded(
                    flex: 2,
                    child: PPButton(
                      title: _step == 3 ? 'Créer' : 'Continuer',
                      loading: _isSubmitting,
                      onPressed: _canContinue() ? _onPrimaryAction : null,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }

  bool _canContinue() {
    switch (_step) {
      case 0:
        return _canContinueStep0;
      case 1:
        return _canContinueStep1;
      default:
        return true;
    }
  }

  void _onPrimaryAction() {
    if (_step < 3) {
      setState(() => _step++);
    } else {
      _submit();
    }
  }

  Widget _buildStep() {
    switch (_step) {
      case 0:
        return _typeStep();
      case 1:
        return _detailsStep();
      case 2:
        return _locationStep();
      default:
        return _settingsStep();
    }
  }

  Widget _typeStep() {
    final types = activityTypeLabels.keys.toList();
    return Column(
      children: [
        for (final t in types) ...[
          PPSelectableOption(
            label: activityTypeLabels[t]!,
            selected: _activityType == t,
            onTap: () => setState(() => _activityType = t),
          ),
          const SizedBox(height: KineticSpacing.sm),
        ],
        if (_activityType == 'OTHER')
          PPInput(controller: _customLabel, label: 'Préciser', placeholder: 'Ex: Escalade'),
      ],
    );
  }

  Widget _detailsStep() {
    return Column(
      children: [
        PPInput(controller: _title, label: 'Titre', placeholder: 'Nom de ton activité'),
        const SizedBox(height: KineticSpacing.md),
        PPInput(controller: _description, label: 'Description', placeholder: 'Optionnel', multiline: true),
        const SizedBox(height: KineticSpacing.md),
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text('Date', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
          subtitle: Text('${_date.day}/${_date.month}/${_date.year}', style: AppTheme.textStyle(KineticTypographyVariant.body)),
          trailing: const Icon(Icons.calendar_today, color: KineticColors.primary),
          onTap: () async {
            final picked = await showDatePicker(
              context: context,
              initialDate: _date,
              firstDate: DateTime.now(),
              lastDate: DateTime.now().add(const Duration(days: 365)),
            );
            if (picked != null) setState(() => _date = picked);
          },
        ),
        ListTile(
          contentPadding: EdgeInsets.zero,
          title: Text('Heure', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
          subtitle: Text(_time.format(context), style: AppTheme.textStyle(KineticTypographyVariant.body)),
          trailing: const Icon(Icons.access_time, color: KineticColors.primary),
          onTap: () async {
            final picked = await showTimePicker(context: context, initialTime: _time);
            if (picked != null) setState(() => _time = picked);
          },
        ),
      ],
    );
  }

  Widget _locationStep() {
    return PPInput(controller: _address, label: 'Adresse', placeholder: 'Où se déroule ton activité ?');
  }

  Widget _settingsStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        PPInput(
          controller: _maxParticipants,
          label: 'Participants max',
          placeholder: 'Optionnel',
          keyboardType: TextInputType.number,
        ),
        const SizedBox(height: KineticSpacing.md),
        Text('Visibilité', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
        const SizedBox(height: KineticSpacing.sm),
        for (final v in activityVisibilityLabels.keys) ...[
          PPSelectableOption(
            label: activityVisibilityLabels[v]!,
            selected: _visibility == v,
            onTap: () => setState(() => _visibility = v),
          ),
          const SizedBox(height: KineticSpacing.sm),
        ],
      ],
    );
  }
}
