import 'package:flutter/cupertino.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';

import 'tokens.dart';

/// Builds the Material [ThemeData] and [CupertinoThemeData] from the Kinetic
/// tokens. Dark-only for now (see plan "Risques" §3) — a light theme can be
/// added here later behind a ThemeMode switch without touching call sites.
class AppTheme {
  const AppTheme._();

  static ThemeData material() {
    final colorScheme = const ColorScheme.dark().copyWith(
      surface: KineticColors.background,
      onSurface: KineticColors.onSurface,
      surfaceContainerLowest: KineticColors.surfaceContainerLowest,
      surfaceContainerLow: KineticColors.surfaceContainerLow,
      surfaceContainer: KineticColors.surfaceContainer,
      surfaceContainerHigh: KineticColors.surfaceContainerHigh,
      surfaceContainerHighest: KineticColors.surfaceContainerHighest,
      primary: KineticColors.primary,
      onPrimary: KineticColors.onPrimary,
      primaryContainer: KineticColors.primaryContainer,
      onPrimaryContainer: KineticColors.onPrimaryContainer,
      secondary: KineticColors.secondary,
      onSecondary: KineticColors.onSecondary,
      secondaryContainer: KineticColors.secondaryContainer,
      onSecondaryContainer: KineticColors.onSecondaryContainer,
      tertiary: KineticColors.tertiary,
      onTertiary: KineticColors.onTertiary,
      tertiaryContainer: KineticColors.tertiaryContainer,
      onTertiaryContainer: KineticColors.onTertiaryContainer,
      error: KineticColors.error,
      onError: KineticColors.onError,
    );

    final textTheme = _materialTextTheme();

    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: colorScheme,
      scaffoldBackgroundColor: KineticColors.background,
      textTheme: textTheme,
      fontFamily: KineticFonts.body,
      splashFactory: InkRipple.splashFactory,
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: KineticColors.surfaceContainer.withValues(alpha: 0.96),
        indicatorColor: KineticColors.surfaceContainerHighest,
        surfaceTintColor: Colors.transparent,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: KineticColors.background,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        centerTitle: true,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: KineticColors.surfaceContainerLow,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(KineticRadius.md),
          borderSide: const BorderSide(color: KineticColors.surfaceContainerHigh),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(KineticRadius.md),
          borderSide: const BorderSide(color: KineticColors.surfaceContainerHigh),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(KineticRadius.md),
          borderSide: const BorderSide(color: KineticColors.primary),
        ),
      ),
    );
  }

  static CupertinoThemeData cupertino() {
    return CupertinoThemeData(
      brightness: Brightness.dark,
      scaffoldBackgroundColor: KineticColors.background,
      barBackgroundColor: KineticColors.surfaceContainer.withValues(alpha: 0.85),
      primaryColor: KineticColors.primary,
      textTheme: CupertinoTextThemeData(
        textStyle: GoogleFonts.inter(
          color: KineticColors.onSurface,
          fontSize: KineticTypography.body.fontSize,
        ),
        navTitleTextStyle: GoogleFonts.montserrat(
          color: KineticColors.onSurface,
          fontWeight: FontWeight.w600,
          fontSize: 17,
        ),
        navLargeTitleTextStyle: GoogleFonts.montserrat(
          color: KineticColors.onSurface,
          fontWeight: FontWeight.w800,
          fontSize: 34,
        ),
      ),
    );
  }

  static TextStyle textStyle(KineticTypographyVariant variant, {Color? color}) {
    final style = KineticTypography.byVariant(variant);
    final base = GoogleFonts.getFont(
      style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      height: style.height,
      letterSpacing: style.letterSpacing,
      color: color ?? KineticColors.onSurface,
    );
    return base;
  }

  static TextTheme _materialTextTheme() {
    return TextTheme(
      displayLarge: textStyle(KineticTypographyVariant.display),
      headlineMedium: textStyle(KineticTypographyVariant.headline),
      titleLarge: textStyle(KineticTypographyVariant.title),
      bodyLarge: textStyle(KineticTypographyVariant.body),
      labelLarge: textStyle(KineticTypographyVariant.label),
      bodySmall: textStyle(KineticTypographyVariant.caption),
    );
  }
}
