import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../application/auth_controller.dart';
import '../application/onboarding_controller.dart';
import 'widgets/auth_scaffold.dart';

/// Port of `apps/mobile/src/app/verify-email.tsx`.
class VerifyEmailScreen extends ConsumerStatefulWidget {
  const VerifyEmailScreen({super.key});

  @override
  ConsumerState<VerifyEmailScreen> createState() => _VerifyEmailScreenState();
}

class _VerifyEmailScreenState extends ConsumerState<VerifyEmailScreen> {
  final _token = TextEditingController();
  bool _isResending = false;
  bool _isVerifying = false;
  String? _message;
  String? _error;

  @override
  void initState() {
    super.initState();
    _token.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _token.dispose();
    super.dispose();
  }

  Future<void> _handleResend() async {
    setState(() {
      _error = null;
      _message = null;
      _isResending = true;
    });
    try {
      final result = await ref.read(authApiProvider).resendVerificationEmail();
      setState(() => _message = result['message'] as String?);
    } catch (_) {
      setState(() => _error = "Impossible de renvoyer l'email. Réessaie plus tard.");
    } finally {
      if (mounted) setState(() => _isResending = false);
    }
  }

  Future<void> _handleVerify() async {
    setState(() {
      _error = null;
      _message = null;
      _isVerifying = true;
    });
    try {
      final result = await ref.read(authApiProvider).verifyEmailToken(_token.text.trim());
      if (result['success'] == true) {
        setState(() => _message = 'Email vérifié avec succès !');
        Future.delayed(const Duration(milliseconds: 1000), () async {
          if (!mounted) return;
          try {
            await ref.read(fitnessProfileApiProvider).getFitnessProfile();
            if (mounted) context.go('/home');
          } catch (_) {
            if (mounted) context.go('/onboarding/goals');
          }
        });
      } else {
        setState(() => _error = result['message'] as String?);
      }
    } catch (_) {
      setState(() => _error = 'Lien de vérification invalide ou expiré.');
    } finally {
      if (mounted) setState(() => _isVerifying = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return AuthScaffold(
      icon: Icons.mark_email_unread,
      tagline: 'Vérifie ton email',
      formTitle: 'Token de vérification',
      subtitle: "Un lien de vérification t'a été envoyé. Saisis le token ci-dessous ou clique sur le lien dans l'email.",
      footer: TextButton(
        onPressed: () => context.go('/home'),
        child: Text(
          "Passer pour l'instant",
          style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)
              .copyWith(fontSize: 14),
        ),
      ),
      children: [
        PPInput(
          controller: _token,
          placeholder: 'Colle le token ici',
          textCapitalization: TextCapitalization.none,
          textInputAction: TextInputAction.done,
          onSubmitted: (_) => _handleVerify(),
        ),
        if (_message != null) AuthSuccessBanner(_message!),
        if (_error != null) AuthErrorBanner(_error!),
        PPButton(
          title: 'Vérifier',
          onPressed: _token.text.trim().isNotEmpty ? _handleVerify : null,
          loading: _isVerifying,
        ),
        PPButton(
          title: "Renvoyer l'email",
          variant: PPButtonVariant.secondary,
          onPressed: _handleResend,
          loading: _isResending,
        ),
      ],
    );
  }
}
