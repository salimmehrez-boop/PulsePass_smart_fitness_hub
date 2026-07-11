import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../auth/application/auth_controller.dart';

const _languages = [('fr', 'Français'), ('en', 'English'), ('ar', 'عربي')];

/// Port of `apps/mobile/src/app/edit-profile.tsx`.
class EditProfileScreen extends ConsumerStatefulWidget {
  const EditProfileScreen({super.key});

  @override
  ConsumerState<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends ConsumerState<EditProfileScreen> {
  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _phone = TextEditingController();
  String _preferredLanguage = 'fr';
  bool _saving = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    final user = ref.read(authControllerProvider).user;
    _firstName.text = user?.firstName ?? '';
    _lastName.text = user?.lastName ?? '';
  }

  @override
  void dispose() {
    _firstName.dispose();
    _lastName.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    setState(() {
      _saving = true;
      _error = null;
    });
    try {
      await ref.read(authControllerProvider.notifier).updateProfile(
            firstName: _firstName.text.trim().isNotEmpty ? _firstName.text.trim() : null,
            lastName: _lastName.text.trim().isNotEmpty ? _lastName.text.trim() : null,
            phone: _phone.text.trim().isNotEmpty ? _phone.text.trim() : null,
            preferredLanguage: _preferredLanguage,
          );
      if (mounted) context.pop();
    } catch (_) {
      setState(() => _error = 'La mise à jour a échoué. Réessaie.');
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'MODIFIER LE PROFIL', showBack: true, onBack: () => context.pop()),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          children: [
            PPInput(controller: _firstName, label: 'Prénom', placeholder: 'Prénom'),
            const SizedBox(height: KineticSpacing.md),
            PPInput(controller: _lastName, label: 'Nom', placeholder: 'Nom'),
            const SizedBox(height: KineticSpacing.md),
            PPInput(
              controller: _phone,
              label: 'Téléphone',
              placeholder: '+33 6 12 34 56 78',
              keyboardType: TextInputType.phone,
            ),
            const SizedBox(height: KineticSpacing.md),
            Text('Langue', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant)),
            const SizedBox(height: KineticSpacing.sm),
            Row(
              children: [
                for (final lang in _languages) ...[
                  Expanded(
                    child: PPButton(
                      title: lang.$2,
                      variant: _preferredLanguage == lang.$1 ? PPButtonVariant.primary : PPButtonVariant.secondary,
                      size: PPButtonSize.sm,
                      onPressed: () => setState(() => _preferredLanguage = lang.$1),
                    ),
                  ),
                  if (lang != _languages.last) const SizedBox(width: KineticSpacing.sm),
                ],
              ],
            ),
            if (_error != null) ...[
              const SizedBox(height: KineticSpacing.md),
              Text(_error!, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
            ],
            const SizedBox(height: KineticSpacing.lg),
            PPButton(title: 'Enregistrer', onPressed: _save, loading: _saving),
            const SizedBox(height: KineticSpacing.sm),
            PPButton(title: 'Annuler', variant: PPButtonVariant.ghost, onPressed: () => context.pop()),
          ],
        ),
      ),
    );
  }
}
