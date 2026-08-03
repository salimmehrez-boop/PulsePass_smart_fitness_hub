import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';

class PPPhotoHero extends StatelessWidget {
  const PPPhotoHero({
    super.key,
    required this.assetPath,
    required this.title,
    required this.subtitle,
    this.eyebrow,
    this.height = 210,
  });

  final String assetPath;
  final String title;
  final String subtitle;
  final String? eyebrow;
  final double height;

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: BorderRadius.circular(KineticRadius.lg),
      child: SizedBox(
        height: height,
        width: double.infinity,
        child: Stack(
          fit: StackFit.expand,
          children: [
            ColorFiltered(
              colorFilter: const ColorFilter.matrix([
                1.10,
                -0.03,
                -0.03,
                0,
                5,
                -0.03,
                1.10,
                -0.03,
                0,
                5,
                -0.03,
                -0.03,
                1.10,
                0,
                5,
                0,
                0,
                0,
                1,
                0,
              ]),
              child: Image.asset(
                assetPath,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) =>
                    const ColoredBox(color: KineticColors.surfaceContainer),
              ),
            ),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.centerLeft,
                  end: Alignment.centerRight,
                  colors: [
                    Color(0xA8181C1F),
                    Color(0x35181C1F),
                    Color(0x00181C1F),
                  ],
                  stops: [0, 0.44, 1],
                ),
              ),
            ),
            const DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.bottomCenter,
                  end: Alignment.topCenter,
                  colors: [Color(0x42181C1F), Colors.transparent],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              child: Align(
                alignment: Alignment.bottomLeft,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 250),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      if (eyebrow != null) ...[
                        Text(
                          eyebrow!,
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.label,
                            color: KineticColors.primary,
                          ).copyWith(fontSize: 10),
                        ),
                        const SizedBox(height: KineticSpacing.xs),
                      ],
                      Text(
                        title,
                        style:
                            AppTheme.textStyle(
                              KineticTypographyVariant.headline,
                            ).copyWith(
                              color: Colors.white,
                              height: 1.12,
                              shadows: const [
                                Shadow(color: Colors.black54, blurRadius: 12),
                              ],
                            ),
                      ),
                      const SizedBox(height: KineticSpacing.xs),
                      Text(
                        subtitle,
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.caption,
                          color: const Color(0xFFE7E5DF),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
