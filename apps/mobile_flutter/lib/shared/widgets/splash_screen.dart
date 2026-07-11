import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

/// Shown while [AuthController] bootstraps (mirrors the `isLoading` splash
/// in `apps/mobile/src/app/_layout.tsx`'s AuthGuard).
class SplashScreen extends StatelessWidget {
  const SplashScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return const Scaffold(
      backgroundColor: KineticColors.background,
      body: Center(
        child: CircularProgressIndicator(color: KineticColors.primary),
      ),
    );
  }
}
