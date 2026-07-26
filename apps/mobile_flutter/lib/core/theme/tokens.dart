import 'package:flutter/widgets.dart';

/// Canonical "Kinetic" design tokens, ported from `packages/ui/src/theme/tokens.ts`.
///
/// Several RN screens (events/*, activities/*, buddy-connections/*) had drifted to a
/// slightly different inline palette. This file is the single source of truth going
/// forward — do not redefine colors ad hoc in feature widgets.
class KineticColors {
  const KineticColors._();

  static const background = Color(0xFF181C1F);
  static const surface = Color(0xFF1D2225);
  static const surfaceDim = Color(0xFF14181A);
  static const surfaceBright = Color(0xFF465257);
  static const surfaceContainerLowest = Color(0xFF111517);
  static const surfaceContainerLow = Color(0xFF202629);
  static const surfaceContainer = Color(0xFF273034);
  static const surfaceContainerHigh = Color(0xFF354045);
  static const surfaceContainerHighest = Color(0xFF465257);

  static const onSurface = Color(0xFFFFFEF8);
  static const onSurfaceVariant = Color(0xFFC8CFCA);

  // A quiet sage accent replaces the former neon green. It remains distinctive
  // for actions and selection without dominating every screen.
  static const primary = Color(0xFFCBEA91);
  static const onPrimary = Color(0xFF19210E);
  static const primaryContainer = Color(0xFF40542A);
  static const onPrimaryContainer = Color(0xFFF0FFD2);

  static const secondary = Color(0xFFE1E7E2);
  static const onSecondary = Color(0xFF24292B);
  static const secondaryContainer = Color(0xFF3D474B);
  static const onSecondaryContainer = Color(0xFFF1F6F2);

  static const tertiary = Color(0xFF91D8E8);
  static const onTertiary = Color(0xFF102A31);
  static const tertiaryContainer = Color(0xFF28505A);
  static const onTertiaryContainer = Color(0xFFDDF8FF);

  static const error = Color(0xFFFFB4AC);
  static const onError = Color(0xFF690005);
  static const success = Color(0xFF83D69B);
  static const warning = Color(0xFFF4C86A);

  static const dataBlue = Color(0xFF6CBED5);
  static const dataPurple = Color(0xFFC0A1DC);
}

class KineticSpacing {
  const KineticSpacing._();

  static const xs = 4.0;
  static const sm = 8.0;
  static const md = 16.0;
  static const lg = 24.0;
  static const xl = 32.0;
}

class KineticRadius {
  const KineticRadius._();

  static const sm = 4.0;
  static const md = 8.0;
  static const lg = 14.0;
  static const full = 9999.0;
}

/// Font families used across the app. Bundled via google_fonts at first,
/// can be switched to local assets under `assets/fonts` later without
/// touching call sites.
class KineticFonts {
  const KineticFonts._();

  static const display = 'Montserrat';
  static const headline = 'Montserrat';
  static const title = 'Montserrat';
  static const body = 'Inter';
  static const label = 'JetBrains Mono';
}

enum KineticTypographyVariant { display, headline, title, body, label, caption }

class KineticTypographyStyle {
  const KineticTypographyStyle({
    required this.fontFamily,
    required this.fontSize,
    required this.fontWeight,
    required this.height,
    this.letterSpacing,
    this.uppercase = false,
  });

  final String fontFamily;
  final double fontSize;
  final FontWeight fontWeight;
  final double height;
  final double? letterSpacing;
  final bool uppercase;
}

class KineticTypography {
  const KineticTypography._();

  static const display = KineticTypographyStyle(
    fontFamily: KineticFonts.display,
    fontSize: 48,
    fontWeight: FontWeight.w800,
    height: 56 / 48,
  );

  static const headline = KineticTypographyStyle(
    fontFamily: KineticFonts.headline,
    fontSize: 24,
    fontWeight: FontWeight.w700,
    height: 32 / 24,
  );

  static const title = KineticTypographyStyle(
    fontFamily: KineticFonts.title,
    fontSize: 20,
    fontWeight: FontWeight.w600,
    height: 28 / 20,
  );

  static const body = KineticTypographyStyle(
    fontFamily: KineticFonts.body,
    fontSize: 16,
    fontWeight: FontWeight.w400,
    height: 24 / 16,
  );

  static const label = KineticTypographyStyle(
    fontFamily: KineticFonts.label,
    fontSize: 12,
    fontWeight: FontWeight.w600,
    height: 16 / 12,
    letterSpacing: 1.2,
    uppercase: true,
  );

  static const caption = KineticTypographyStyle(
    fontFamily: KineticFonts.body,
    fontSize: 12,
    fontWeight: FontWeight.w400,
    height: 18 / 12,
  );

  static KineticTypographyStyle byVariant(KineticTypographyVariant variant) {
    switch (variant) {
      case KineticTypographyVariant.display:
        return display;
      case KineticTypographyVariant.headline:
        return headline;
      case KineticTypographyVariant.title:
        return title;
      case KineticTypographyVariant.body:
        return body;
      case KineticTypographyVariant.label:
        return label;
      case KineticTypographyVariant.caption:
        return caption;
    }
  }
}
