import 'package:flutter/widgets.dart';

/// Canonical "Kinetic" design tokens, ported from `packages/ui/src/theme/tokens.ts`.
///
/// Several RN screens (events/*, activities/*, buddy-connections/*) had drifted to a
/// slightly different inline palette. This file is the single source of truth going
/// forward — do not redefine colors ad hoc in feature widgets.
class KineticColors {
  const KineticColors._();

  static const background = Color(0xFF111315);
  static const surface = Color(0xFF15181A);
  static const surfaceDim = Color(0xFF101214);
  static const surfaceBright = Color(0xFF32373A);
  static const surfaceContainerLowest = Color(0xFF0C0E0F);
  static const surfaceContainerLow = Color(0xFF171A1C);
  static const surfaceContainer = Color(0xFF1C2022);
  static const surfaceContainerHigh = Color(0xFF292E31);
  static const surfaceContainerHighest = Color(0xFF353B3E);

  static const onSurface = Color(0xFFF2F0EA);
  static const onSurfaceVariant = Color(0xFFAEB2AE);

  // A quiet sage accent replaces the former neon green. It remains distinctive
  // for actions and selection without dominating every screen.
  static const primary = Color(0xFFB7C79A);
  static const onPrimary = Color(0xFF20251B);
  static const primaryContainer = Color(0xFF30392A);
  static const onPrimaryContainer = Color(0xFFDCE8C9);

  static const secondary = Color(0xFFC4C6C2);
  static const onSecondary = Color(0xFF282B2C);
  static const secondaryContainer = Color(0xFF353A3C);
  static const onSecondaryContainer = Color(0xFFD7DAD6);

  static const tertiary = Color(0xFF9FB6BD);
  static const onTertiary = Color(0xFF17282C);
  static const tertiaryContainer = Color(0xFF2A3B40);
  static const onTertiaryContainer = Color(0xFFD1E5EA);

  static const error = Color(0xFFE5A6A0);
  static const onError = Color(0xFF690005);
  static const success = Color(0xFF78AD87);
  static const warning = Color(0xFFD6B56F);

  static const dataBlue = Color(0xFF779AA8);
  static const dataPurple = Color(0xFF9C8EAA);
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
