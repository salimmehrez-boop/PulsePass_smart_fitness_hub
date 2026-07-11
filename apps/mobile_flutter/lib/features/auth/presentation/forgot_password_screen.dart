import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../application/auth_controller.dart';
import 'widgets/auth_scaffold.dart';

/// Port of `apps/mobile/src/app/(auth)/forgot-password.tsx`.
class ForgotPasswordScreen extends ConsumerStatefulWidget {
  const ForgotPasswordScreen({super.key});

  @override
  ConsumerState<ForgotPasswordScreen> createState() => _ForgotPasswordScreenState();
}

class _ForgotPasswordScreenState extends ConsumerState<ForgotPasswordScreen> {
  final _email = TextEditingController();
  bool _isLoading = false;
  String? _message;
  String? _error;

  @override
  void initState() {
    super.initState();
    _email.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _handleSubmit() async {
    setState(() {
      _error = null;
      _message = null;
      _isLoading = true;
    });
    try {
      final result = await ref.read(authApiProvider).forgotPassword(_email.text);
      setState(() => _message = result['message'] as String?);
    } catch (_) {
      setState(() => _error = 'Impossible de traiter la demande. Réessaie plus tard.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuthScaffold(
      icon: Icons.mail,
      tagline: 'Réinitialisation du mot de passe',
      formTitle: 'Mot de passe oublié',
      subtitle: "Saisis ton email et nous t'enverrons un lien de réinitialisation.",
      footer: TextButton.icon(
        onPressed: () => context.pop(),
        icon: const Icon(Icons.arrow_back, size: 16, color: KineticColors.onSurfaceVariant),
        label: Text(
          'Retour à la connexion',
          style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)
              .copyWith(fontSize: 14),
        ),
      ),
      children: [
        PPInput(
          controller: _email,
          label: 'Email',
          placeholder: 'ton@email.com',
          keyboardType: TextInputType.emailAddress,
          textCapitalization: TextCapitalization.none,
          autofillHints: const [AutofillHints.email],
          textInputAction: TextInputAction.send,
          onSubmitted: (_) => _handleSubmit(),
        ),
        if (_message != null) AuthSuccessBanner(_message!),
        if (_error != null) AuthErrorBanner(_error!),
        PPButton(
          title: 'Envoyer le lien',
          onPressed: _email.text.isNotEmpty ? _handleSubmit : null,
          loading: _isLoading,
        ),
      ],
    );
  }
}
