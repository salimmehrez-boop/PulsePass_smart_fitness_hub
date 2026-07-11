import 'package:flutter/material.dart';

import '../../../../core/theme/app_theme.dart';
import '../../../../core/theme/tokens.dart';

/// Shared brand-header + form-card layout used by login/register/forgot-password/
/// reset-password/verify-email — consolidates the near-identical boilerplate that
/// was duplicated across those 5 RN screens.
class AuthScaffold extends StatelessWidget {
  const AuthScaffold({
    super.key,
    required this.icon,
    required this.tagline,
    required this.formTitle,
    required this.children,
    this.subtitle,
    this.footer,
  });

  final IconData icon;
  final String tagline;
  final String formTitle;
  final String? subtitle;
  final List<Widget> children;
  final Widget? footer;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.fromLTRB(24, 24, 24, 40),
          child: Column(
            children: [
              Container(
                width: 64,
                height: 64,
                margin: const EdgeInsets.only(bottom: 8),
                decoration: BoxDecoration(
                  color: KineticColors.primary,
                  borderRadius: BorderRadius.circular(20),
                  boxShadow: [
                    BoxShadow(color: KineticColors.primary.withValues(alpha: 0.35), blurRadius: 24),
                  ],
                ),
                child: Icon(icon, size: 30, color: KineticColors.onPrimary),
              ),
              Text(
                'PULSEPASS',
                style: AppTheme.textStyle(KineticTypographyVariant.headline).copyWith(
                  fontSize: 22,
                  fontWeight: FontWeight.w900,
                  letterSpacing: 4,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                tagline,
                style: AppTheme.textStyle(
                  KineticTypographyVariant.caption,
                  color: KineticColors.onSurfaceVariant,
                ).copyWith(fontSize: 13),
              ),
              const SizedBox(height: 24),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(24),
                decoration: BoxDecoration(
                  color: KineticColors.surfaceContainerLow,
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(color: KineticColors.surfaceContainerHigh),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(formTitle, style: AppTheme.textStyle(KineticTypographyVariant.title)),
                    if (subtitle != null) ...[
                      const SizedBox(height: 4),
                      Text(
                        subtitle!,
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.body,
                          color: KineticColors.onSurfaceVariant,
                        ).copyWith(fontSize: 14, height: 20 / 14),
                      ),
                    ],
                    const SizedBox(height: 16),
                    ...children.expand((w) => [w, const SizedBox(height: 16)]).take(children.length * 2 - 1),
                  ],
                ),
              ),
              if (footer != null) ...[const SizedBox(height: 16), footer!],
            ],
          ),
        ),
      ),
    );
  }
}

class AuthErrorBanner extends StatelessWidget {
  const AuthErrorBanner(this.message, {super.key});

  final String message;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF3D1515),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFF7A2929)),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline, size: 15, color: KineticColors.error),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)
                  .copyWith(fontSize: 13),
            ),
          ),
        ],
      ),
    );
  }
}

class AuthSuccessBanner extends StatelessWidget {
  const AuthSuccessBanner(this.message, {super.key});

  final String message;
  static const _success = Color(0xFF57F287);

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: const Color(0xFF0A2A1A),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: const Color(0xFF1A5A30)),
      ),
      child: Row(
        children: [
          const Icon(Icons.check_circle, size: 15, color: _success),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: AppTheme.textStyle(KineticTypographyVariant.body, color: _success)
                  .copyWith(fontSize: 13),
            ),
          ),
        ],
      ),
    );
  }
}
