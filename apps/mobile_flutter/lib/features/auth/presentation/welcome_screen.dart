import 'dart:io' show Platform;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../application/auth_controller.dart';

/// Port of `apps/mobile/src/app/index.tsx`.
class WelcomeScreen extends ConsumerStatefulWidget {
  const WelcomeScreen({super.key});

  @override
  ConsumerState<WelcomeScreen> createState() => _WelcomeScreenState();
}

class _WelcomeScreenState extends ConsumerState<WelcomeScreen> {
  String? _error;
  bool _isLoading = false;

  Future<void> _handleGoogle() async {
    setState(() {
      _error = null;
      _isLoading = true;
    });
    try {
      // TODO(oauth-config): wire real Google ID token once client IDs are configured.
      await ref
          .read(authControllerProvider.notifier)
          .oauthSignIn(idToken: '', provider: 'GOOGLE');
    } catch (_) {
      setState(() => _error = 'Impossible de finaliser la connexion.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(24, 32, 24, 24),
          child: Column(
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          color: KineticColors.primary,
                          borderRadius: BorderRadius.circular(8),
                        ),
                        alignment: Alignment.center,
                        child: const Text('⚡', style: TextStyle(fontSize: 16)),
                      ),
                      const SizedBox(width: 8),
                      Text(
                        'PulsePass',
                        style: AppTheme.textStyle(KineticTypographyVariant.title)
                            .copyWith(fontWeight: FontWeight.w800),
                      ),
                    ],
                  ),
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: KineticColors.surfaceContainerLow),
                    ),
                    child: Text(
                      'FR',
                      style: AppTheme.textStyle(
                        KineticTypographyVariant.label,
                        color: KineticColors.onSurfaceVariant,
                      ).copyWith(fontSize: 12, letterSpacing: 1),
                    ),
                  ),
                ],
              ),
              Expanded(
                child: Align(
                  alignment: Alignment.bottomLeft,
                  child: Padding(
                    padding: const EdgeInsets.only(bottom: 40),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Text(
                          'VOTRE PERFORMANCE. NOTRE PASS.',
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.label,
                            color: KineticColors.primary,
                          ).copyWith(fontSize: 11, letterSpacing: 2),
                        ),
                        const SizedBox(height: 12),
                        Text(
                          "Accédez aux\nmeilleures espaces de\nfitness en un clin d'œil.",
                          style: AppTheme.textStyle(KineticTypographyVariant.headline)
                              .copyWith(fontSize: 28, height: 38 / 28),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              Column(
                children: [
                  if (_error != null) ...[
                    Text(
                      _error!,
                      textAlign: TextAlign.center,
                      style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)
                          .copyWith(fontSize: 13),
                    ),
                    const SizedBox(height: 12),
                  ],
                  SizedBox(
                    width: double.infinity,
                    child: Material(
                      color: KineticColors.primary,
                      borderRadius: BorderRadius.circular(12),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(12),
                        onTap: () => context.push('/register'),
                        child: Container(
                          padding: const EdgeInsets.symmetric(vertical: 16),
                          alignment: Alignment.center,
                          child: Text(
                            'Commencer →',
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.body,
                              color: KineticColors.onPrimary,
                            ).copyWith(fontSize: 16, fontWeight: FontWeight.w700, letterSpacing: 0.5),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    children: [
                      const Expanded(child: Divider(color: KineticColors.surfaceContainerHigh)),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 10),
                        child: Text(
                          'OU SE CONNECTER AVEC',
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.label,
                            color: KineticColors.onSurfaceVariant,
                          ).copyWith(fontSize: 9, letterSpacing: 1.5),
                        ),
                      ),
                      const Expanded(child: Divider(color: KineticColors.surfaceContainerHigh)),
                    ],
                  ),
                  const SizedBox(height: 12),
                  _SocialButton(
                    icon: 'G',
                    label: 'Connexion via Google',
                    onTap: _isLoading ? null : _handleGoogle,
                  ),
                  if (!kIsWeb && Platform.isIOS) ...[
                    const SizedBox(height: 12),
                    _SocialButton(
                      icon: '',
                      label: 'Connexion via Apple',
                      onTap: () => context.push('/login'),
                    ),
                  ],
                  const SizedBox(height: 12),
                  _SocialButton(
                    icon: 'f',
                    label: 'Connexion via Facebook',
                    onTap: () => context.push('/login'),
                  ),
                  TextButton(
                    onPressed: () => context.push('/login'),
                    child: RichText(
                      text: TextSpan(
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.body,
                          color: KineticColors.onSurfaceVariant,
                        ).copyWith(fontSize: 13),
                        children: [
                          const TextSpan(text: 'Vous avez déjà un compte ? '),
                          TextSpan(
                            text: 'Se connecter',
                            style: TextStyle(color: KineticColors.primary, fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),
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
}

class _SocialButton extends StatelessWidget {
  const _SocialButton({required this.icon, required this.label, required this.onTap});

  final String icon;
  final String label;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: KineticColors.surfaceContainerLow,
      borderRadius: BorderRadius.circular(12),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(12),
        child: Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: KineticColors.surfaceContainerHigh),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              SizedBox(
                width: 20,
                child: Text(
                  icon,
                  textAlign: TextAlign.center,
                  style: AppTheme.textStyle(KineticTypographyVariant.body)
                      .copyWith(fontWeight: FontWeight.w700, fontSize: 16),
                ),
              ),
              const SizedBox(width: 12),
              Text(label, style: AppTheme.textStyle(KineticTypographyVariant.body).copyWith(fontSize: 14)),
            ],
          ),
        ),
      ),
    );
  }
}
