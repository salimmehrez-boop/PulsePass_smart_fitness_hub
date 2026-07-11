import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../../shared/widgets/pp_selectable_option.dart';
import '../application/tournaments_providers.dart';
import '../data/tournaments_api.dart';

/// Port of `apps/mobile/src/app/tournaments/create.tsx`. Dates are raw
/// "YYYY-MM-DD" text fields (parsed via `DateTime.parse`), matching the RN
/// app's lack of native date pickers there.
class TournamentCreateScreen extends ConsumerStatefulWidget {
  const TournamentCreateScreen({super.key});

  @override
  ConsumerState<TournamentCreateScreen> createState() => _TournamentCreateScreenState();
}

class _TournamentCreateScreenState extends ConsumerState<TournamentCreateScreen> {
  final _name = TextEditingController();
  String _sport = tournamentSports.first;
  String _format = tournamentFormats.first;
  final _maxParticipants = TextEditingController(text: '16');
  final _registrationDeadline = TextEditingController();
  final _startAt = TextEditingController();
  final _endAt = TextEditingController();
  final _address = TextEditingController();
  final _price = TextEditingController(text: '0');
  bool _isSubmitting = false;
  String? _error;

  Future<void> _submit() async {
    setState(() {
      _error = null;
      _isSubmitting = true;
    });
    try {
      final tournament = await ref.read(tournamentsApiProvider).createTournament({
        'name': _name.text,
        'sport': _sport,
        'format': _format,
        'maxParticipants': int.tryParse(_maxParticipants.text) ?? 16,
        'registrationDeadline': DateTime.parse(_registrationDeadline.text).toUtc().toIso8601String(),
        'startAt': DateTime.parse(_startAt.text).toUtc().toIso8601String(),
        'endAt': DateTime.parse(_endAt.text).toUtc().toIso8601String(),
        if (_address.text.isNotEmpty) 'address': _address.text,
        'price': int.tryParse(_price.text) ?? 0,
      });
      if (mounted) context.pushReplacement('/tournaments/${tournament['id']}');
    } catch (_) {
      setState(() => _error = 'Impossible de créer le tournoi. Vérifie les dates (AAAA-MM-JJ).');
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'CRÉER UN TOURNOI', showBack: true, onBack: () => context.pop()),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          children: [
            PPInput(controller: _name, label: 'Nom', placeholder: 'Nom du tournoi'),
            const SizedBox(height: KineticSpacing.md),
            Text('Sport', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
            const SizedBox(height: KineticSpacing.sm),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final s in tournamentSports)
                  ChoiceChip(
                    label: Text(tournamentSportLabels[s]!),
                    selected: _sport == s,
                    onSelected: (_) => setState(() => _sport = s),
                    selectedColor: KineticColors.primary,
                    labelStyle: TextStyle(color: _sport == s ? KineticColors.onPrimary : KineticColors.onSurfaceVariant),
                    backgroundColor: KineticColors.surfaceContainerLow,
                  ),
              ],
            ),
            const SizedBox(height: KineticSpacing.md),
            Text('Format', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
            const SizedBox(height: KineticSpacing.sm),
            for (final f in tournamentFormats) ...[
              PPSelectableOption(label: tournamentFormatLabels[f]!, selected: _format == f, onTap: () => setState(() => _format = f)),
              const SizedBox(height: KineticSpacing.sm),
            ],
            const SizedBox(height: KineticSpacing.sm),
            PPInput(controller: _maxParticipants, label: 'Participants max', keyboardType: TextInputType.number),
            const SizedBox(height: KineticSpacing.md),
            PPInput(controller: _registrationDeadline, label: 'Date limite d\'inscription', placeholder: 'AAAA-MM-JJ'),
            const SizedBox(height: KineticSpacing.md),
            PPInput(controller: _startAt, label: 'Date de début', placeholder: 'AAAA-MM-JJ'),
            const SizedBox(height: KineticSpacing.md),
            PPInput(controller: _endAt, label: 'Date de fin', placeholder: 'AAAA-MM-JJ'),
            const SizedBox(height: KineticSpacing.md),
            PPInput(controller: _address, label: 'Adresse', placeholder: 'Optionnel'),
            const SizedBox(height: KineticSpacing.md),
            PPInput(controller: _price, label: 'Prix (centimes)', keyboardType: TextInputType.number),
            if (_error != null) ...[
              const SizedBox(height: KineticSpacing.md),
              Text(_error!, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
            ],
            const SizedBox(height: KineticSpacing.lg),
            PPButton(title: 'Créer', onPressed: _name.text.isNotEmpty ? _submit : null, loading: _isSubmitting),
          ],
        ),
      ),
    );
  }
}
