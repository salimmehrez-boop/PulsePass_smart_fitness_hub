import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';
import 'pp_button.dart';

/// Port of `apps/mobile/src/app/+not-found.tsx`.
class NotFoundScreen extends StatelessWidget {
  const NotFoundScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(KineticSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text('404', style: AppTheme.textStyle(KineticTypographyVariant.display, color: KineticColors.primary)),
              const SizedBox(height: KineticSpacing.sm),
              Text('Cette page n\'existe pas.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
              const SizedBox(height: KineticSpacing.lg),
              PPButton(title: "Retour à l'accueil", onPressed: () => context.go('/home')),
            ],
          ),
        ),
      ),
    );
  }
}
