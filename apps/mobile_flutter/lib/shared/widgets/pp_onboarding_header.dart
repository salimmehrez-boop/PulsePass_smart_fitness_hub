import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

/// Port of `apps/mobile/src/components/OnboardingHeader.tsx`.
class PPOnboardingHeader extends StatelessWidget {
  const PPOnboardingHeader({
    super.key,
    required this.step,
    required this.totalSteps,
    required this.title,
    required this.icon,
    this.subtitle,
  });

  final int step;
  final int totalSteps;
  final String title;
  final String? subtitle;
  final IconData icon;

  static const _onVariant = KineticColors.onSurfaceVariant;

  @override
  Widget build(BuildContext context) {
    final percent = ((step / totalSteps) * 100).round();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'ÉTAPE $step / $totalSteps',
              style: const TextStyle(
                fontFamily: KineticFonts.label,
                fontSize: 10,
                fontWeight: FontWeight.w700,
                color: _onVariant,
                letterSpacing: 1.5,
              ),
            ),
            Text(
              '$percent%',
              semanticsLabel: '$percent% complété',
              style: const TextStyle(
                fontFamily: KineticFonts.label,
                fontSize: 10,
                fontWeight: FontWeight.w700,
                color: _onVariant,
                letterSpacing: 1.5,
              ),
            ),
          ],
        ),
        const SizedBox(height: 16),
        Semantics(
          label: 'Progression',
          value: '$step sur $totalSteps',
          child: Row(
            children: [
              for (var i = 0; i < totalSteps; i++)
                Expanded(
                  child: Container(
                    margin: EdgeInsets.only(right: i == totalSteps - 1 ? 0 : 6),
                    height: 3,
                    decoration: BoxDecoration(
                      color: i < step
                          ? KineticColors.primary
                          : i == step
                          ? KineticColors.primary.withValues(alpha: 0.5)
                          : KineticColors.surfaceContainerHigh,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Row(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            Container(
              width: 48,
              height: 48,
              decoration: BoxDecoration(
                color: KineticColors.primary,
                borderRadius: BorderRadius.circular(14),
                boxShadow: [
                  BoxShadow(
                    color: KineticColors.primary.withValues(alpha: 0.3),
                    blurRadius: 12,
                  ),
                ],
              ),
              child: Icon(icon, size: 22, color: KineticColors.onPrimary),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    title,
                    style: const TextStyle(
                      fontFamily: KineticFonts.display,
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                      color: KineticColors.onSurface,
                      height: 28 / 22,
                    ),
                  ),
                  if (subtitle != null) ...[
                    const SizedBox(height: 3),
                    Text(
                      subtitle!,
                      style: const TextStyle(
                        fontFamily: KineticFonts.body,
                        fontSize: 13,
                        color: _onVariant,
                        height: 18 / 13,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ],
    );
  }
}
