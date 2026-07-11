import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

/// Port of `apps/mobile/src/components/AppHeader.tsx`.
class PPAppHeader extends StatelessWidget implements PreferredSizeWidget {
  const PPAppHeader({
    super.key,
    this.title = 'PULSEPASS',
    this.showBack = false,
    this.onBack,
    this.rightIcon,
    this.onRightAction,
  });

  final String title;
  final bool showBack;
  final VoidCallback? onBack;
  final IconData? rightIcon;
  final VoidCallback? onRightAction;

  @override
  Size get preferredSize => const Size.fromHeight(57);

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: const BoxDecoration(
        color: KineticColors.background,
        border: Border(bottom: BorderSide(color: KineticColors.surfaceContainerHigh)),
      ),
      child: SafeArea(
        bottom: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            SizedBox(
              height: 56,
              child: Row(
                children: [
                  SizedBox(
                    width: 40,
                    child: showBack
                        ? IconButton(
                            icon: const Icon(Icons.arrow_back, color: KineticColors.onSurface),
                            tooltip: 'Retour',
                            onPressed: onBack,
                          )
                        : null,
                  ),
                  Expanded(
                    child: Text(
                      title,
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: KineticColors.onSurface,
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 2,
                        fontFamily: KineticFonts.display,
                      ),
                    ),
                  ),
                  SizedBox(
                    width: 40,
                    child: rightIcon != null
                        ? IconButton(
                            icon: Icon(rightIcon, color: KineticColors.onSurface),
                            tooltip: 'Action',
                            onPressed: onRightAction,
                          )
                        : null,
                  ),
                ],
              ),
            ),
            Container(height: 1, color: KineticColors.primary.withValues(alpha: 0.25)),
          ],
        ),
      ),
    );
  }
}
