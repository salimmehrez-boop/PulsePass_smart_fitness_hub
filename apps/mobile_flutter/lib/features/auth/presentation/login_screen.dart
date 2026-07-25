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

/// Port of `apps/mobile/src/app/(auth)/login.tsx`.
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _showPassword = false;
  bool _isLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _email.addListener(_onFieldChanged);
    _password.addListener(_onFieldChanged);
  }

  void _onFieldChanged() => setState(() {});

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _handleLogin() async {
    setState(() {
      _error = null;
      _isLoading = true;
    });
    try {
      await ref
          .read(authControllerProvider.notifier)
          .login(email: _email.text.trim(), password: _password.text);
      if (mounted) context.go('/home');
    } catch (_) {
      setState(() => _error = 'Email ou mot de passe invalide.');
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
    final canSubmit = _email.text.isNotEmpty && _password.text.isNotEmpty;

    return AuthScaffold(
      icon: Icons.bolt,
      tagline: 'Bienvenue, sportif.',
      formTitle: 'Connexion',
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
                'Pas encore de compte ? ',
                style: AppTheme.textStyle(
                  KineticTypographyVariant.body,
                  color: KineticColors.onSurfaceVariant,
                ).copyWith(fontSize: 14),
              ),
              GestureDetector(
                onTap: () => context.push('/register'),
                child: Text(
                  "S'inscrire",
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
          controller: _email,
          label: 'Email',
          placeholder: 'ton@email.com',
          keyboardType: TextInputType.emailAddress,
          textCapitalization: TextCapitalization.none,
          autofillHints: const [AutofillHints.email],
          textInputAction: TextInputAction.next,
        ),
        PPInput(
          controller: _password,
          label: 'Mot de passe',
          placeholder: '••••••••',
          obscureText: !_showPassword,
          autofillHints: const [AutofillHints.password],
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => _handleLogin(),
          suffixIcon: IconButton(
            icon: Icon(
              _showPassword ? Icons.visibility_off : Icons.visibility,
              size: 18,
            ),
            onPressed: () => setState(() => _showPassword = !_showPassword),
          ),
        ),
        Align(
          alignment: Alignment.centerRight,
          child: GestureDetector(
            onTap: () => context.push('/forgot-password'),
            child: Text(
              'Mot de passe oublié ?',
              style: AppTheme.textStyle(
                KineticTypographyVariant.body,
                color: KineticColors.primary,
              ).copyWith(fontSize: 12, decoration: TextDecoration.underline),
            ),
          ),
        ),
        if (_error != null) AuthErrorBanner(_error!),
        PPButton(
          title: 'Se connecter',
          onPressed: canSubmit ? _handleLogin : null,
          loading: _isLoading,
        ),
      ],
    );
  }
}
