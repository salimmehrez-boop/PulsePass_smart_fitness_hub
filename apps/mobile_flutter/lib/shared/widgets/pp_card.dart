import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

/// Port of `packages/ui/src/components/Card.tsx`.
class PPCard extends StatelessWidget {
  const PPCard({super.key, required this.child, this.onTap, this.glow = false, this.padding});

  final Widget child;
  final VoidCallback? onTap;
  final bool glow;
  final EdgeInsetsGeometry? padding;

  @override
  Widget build(BuildContext context) {
    final borderColor = glow
        ? KineticColors.primary.withValues(alpha: 0.25)
        : KineticColors.surfaceContainerHigh;

    final content = Container(
      padding: padding ?? const EdgeInsets.all(KineticSpacing.md),
      decoration: BoxDecoration(
        color: KineticColors.surfaceContainer,
        borderRadius: BorderRadius.circular(KineticRadius.lg),
        border: Border.all(color: borderColor),
        boxShadow: [
          BoxShadow(
            color: (glow ? KineticColors.primary : Colors.black)
                .withValues(alpha: glow ? 0.15 : 0.12),
            blurRadius: glow ? 12 : 8,
            offset: const Offset(0, 2),
          ),
        ],
      ),
      child: child,
    );

    if (onTap == null) return content;

    return Material(
      color: Colors.transparent,
      borderRadius: BorderRadius.circular(KineticRadius.lg),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(KineticRadius.lg),
        child: content,
      ),
    );
  }
}
