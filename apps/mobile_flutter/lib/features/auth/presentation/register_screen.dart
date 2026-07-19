import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../../shared/widgets/pp_social_login_buttons.dart';
import '../application/auth_controller.dart';
import 'widgets/auth_scaffold.dart';
import 'widgets/password_rule_chip.dart';

/// Port of `apps/mobile/src/app/(auth)/register.tsx`.
class RegisterScreen extends ConsumerStatefulWidget {
  const RegisterScreen({super.key, this.invitationToken, this.invitedEmail});

  final String? invitationToken;
  final String? invitedEmail;

  @override
  ConsumerState<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends ConsumerState<RegisterScreen> {
  final _firstName = TextEditingController();
  final _lastName = TextEditingController();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _showPassword = false;
  bool _isLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    if (widget.invitedEmail != null) _email.text = widget.invitedEmail!;
    for (final c in [_firstName, _lastName, _email, _password]) {
      c.addListener(_onFieldChanged);
    }
  }

  void _onFieldChanged() => setState(() {});

  @override
  void dispose() {
    _firstName.dispose();
    _lastName.dispose();
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _handleRegister() async {
    setState(() => _error = null);
    final passwordError = PasswordValidation.validate(_password.text);
    if (passwordError != null) {
      setState(() => _error = passwordError);
      return;
    }
    setState(() => _isLoading = true);
    try {
      await ref
          .read(authControllerProvider.notifier)
          .register(
            email: _email.text,
            password: _password.text,
            firstName: _firstName.text,
            lastName: _lastName.text,
            invitationToken: widget.invitationToken,
          );
      if (mounted) context.push('/verify-email');
    } catch (_) {
      setState(
        () => _error = widget.invitationToken == null
            ? "Une invitation d'entreprise valide est requise."
            : "Impossible d'activer cette invitation. Vérifiez l'adresse email.",
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _handleOAuth(String idToken, String provider) async {
    setState(() {
      _error = null;
      _isLoading = true;
    });
    try {
      await ref
          .read(authControllerProvider.notifier)
          .oauthSignIn(idToken: idToken, provider: provider);
      if (mounted) context.go('/home');
    } catch (_) {
      setState(() => _error = 'Impossible de finaliser la connexion sociale.');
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
    final canSubmit =
        _email.text.isNotEmpty &&
        _password.text.isNotEmpty &&
        _firstName.text.isNotEmpty;

    return AuthScaffold(
      icon: Icons.bolt,
      tagline: 'Commence ton aventure.',
      formTitle: 'Créer un compte',
      footer: Column(
        children: [
          PPSocialLoginButtons(
            onIdToken: _handleOAuth,
            onError: (m) => setState(() => _error = m),
          ),
          const SizedBox(height: 16),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                'Déjà un compte ? ',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.body,
                  color: KineticColors.onSurfaceVariant,
                ).copyWith(fontSize: 14),
              ),
              GestureDetector(
                onTap: () => context.push('/login'),
                child: Text(
                  'Se connecter',
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.title,
                    color: KineticColors.primary,
                  ).copyWith(fontSize: 14, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ],
      ),
      children: [
        PPInput(
          controller: _firstName,
          label: 'Prénom',
          placeholder: 'Prénom',
          autofillHints: const [AutofillHints.givenName],
        ),
        PPInput(
          controller: _lastName,
          label: 'Nom',
          placeholder: 'Nom de famille',
          autofillHints: const [AutofillHints.familyName],
        ),
        PPInput(
          controller: _email,
          label: 'Email',
          placeholder: 'ton@email.com',
          keyboardType: TextInputType.emailAddress,
          textCapitalization: TextCapitalization.none,
          autofillHints: const [AutofillHints.email],
          enabled: widget.invitedEmail == null,
        ),
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            PPInput(
              controller: _password,
              label: 'Mot de passe',
              placeholder: '••••••••',
              obscureText: !_showPassword,
              autofillHints: const [AutofillHints.newPassword],
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _handleRegister(),
              suffixIcon: IconButton(
                icon: Icon(
                  _showPassword ? Icons.visibility_off : Icons.visibility,
                  size: 18,
                ),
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
        if (_error != null) AuthErrorBanner(_error!),
        PPButton(
          title: "S'inscrire",
          onPressed: canSubmit ? _handleRegister : null,
          loading: _isLoading,
        ),
      ],
    );
  }
}
