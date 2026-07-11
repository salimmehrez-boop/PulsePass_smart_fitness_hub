import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../application/auth_controller.dart';
import 'widgets/auth_scaffold.dart';
import 'widgets/password_rule_chip.dart';

/// Port of `apps/mobile/src/app/(auth)/reset-password.tsx`. `token` comes from
/// the deep-linked reset-password email (query param), mirroring
/// `useLocalSearchParams<{ token?: string }>()`.
class ResetPasswordScreen extends ConsumerStatefulWidget {
  const ResetPasswordScreen({super.key, this.token});

  final String? token;

  @override
  ConsumerState<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends ConsumerState<ResetPasswordScreen> {
  final _password = TextEditingController();
  final _confirmPassword = TextEditingController();
  bool _showPassword = false;
  bool _showConfirm = false;
  bool _isLoading = false;
  String? _message;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.token == null) {
      _error = 'Lien de réinitialisation invalide ou manquant.';
    }
    _password.addListener(() => setState(() {}));
    _confirmPassword.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _password.dispose();
    _confirmPassword.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit() async {
    setState(() {
      _error = null;
      _message = null;
    });
    if (widget.token == null) {
      setState(() => _error = 'Lien de réinitialisation invalide.');
      return;
    }
    final passwordError = PasswordValidation.validate(_password.text);
    if (passwordError != null) {
      setState(() => _error = passwordError);
      return;
    }
    if (_password.text != _confirmPassword.text) {
      setState(() => _error = 'Les mots de passe ne correspondent pas.');
      return;
    }
    setState(() => _isLoading = true);
    try {
      final result = await ref
          .read(authApiProvider)
          .resetPassword(token: widget.token!, password: _password.text);
      if (result['success'] == true) {
        setState(() => _message = 'Mot de passe réinitialisé avec succès !');
        Future.delayed(const Duration(milliseconds: 1500), () {
          if (mounted) context.go('/login');
        });
      } else {
        setState(() => _error = result['message'] as String?);
      }
    } catch (_) {
      setState(() => _error = 'Impossible de réinitialiser le mot de passe.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final password = _password.text;
    final ruleLength = PasswordValidation.hasLength(password);
    final ruleUpper = PasswordValidation.hasUpper(password);
    final ruleDigit = PasswordValidation.hasDigit(password);

    return AuthScaffold(
      icon: Icons.lock_reset,
      tagline: 'Nouveau mot de passe',
      formTitle: 'Réinitialisation',
      subtitle: 'Choisis un mot de passe sécurisé.',
      children: [
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PPInput(
              controller: _password,
              label: 'Nouveau mot de passe',
              placeholder: '••••••••',
              obscureText: !_showPassword,
              autofillHints: const [AutofillHints.newPassword],
              suffixIcon: IconButton(
                icon: Icon(_showPassword ? Icons.visibility_off : Icons.visibility, size: 18),
                onPressed: () => setState(() => _showPassword = !_showPassword),
              ),
            ),
            if (password.isNotEmpty) ...[
              const SizedBox(height: 6),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [
                  PasswordRuleChip(met: ruleLength, label: '8 caractères'),
                  PasswordRuleChip(met: ruleUpper, label: 'Majuscule'),
                  PasswordRuleChip(met: ruleDigit, label: 'Chiffre'),
                ],
              ),
            ],
          ],
        ),
        PPInput(
          controller: _confirmPassword,
          label: 'Confirmer',
          placeholder: '••••••••',
          obscureText: !_showConfirm,
          autofillHints: const [AutofillHints.newPassword],
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => _handleSubmit(),
          suffixIcon: IconButton(
            icon: Icon(_showConfirm ? Icons.visibility_off : Icons.visibility, size: 18),
            onPressed: () => setState(() => _showConfirm = !_showConfirm),
          ),
        ),
        if (_message != null) AuthSuccessBanner(_message!),
        if (_error != null) AuthErrorBanner(_error!),
        PPButton(
          title: 'Réinitialiser',
          onPressed: (_password.text.isNotEmpty && _confirmPassword.text.isNotEmpty && widget.token != null)
              ? _handleSubmit
              : null,
          loading: _isLoading,
        ),
      ],
    );
  }
}
