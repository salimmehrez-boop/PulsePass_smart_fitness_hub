import 'package:flutter/material.dart';

import '../../../../core/theme/tokens.dart';

/// Port of the inline `PasswordRule` chip in `register.tsx` / `reset-password.tsx`.
class PasswordRuleChip extends StatelessWidget {
  const PasswordRuleChip({super.key, required this.met, required this.label});

  final bool met;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: met ? KineticColors.primary : KineticColors.surfaceContainerHigh,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(met ? Icons.check : Icons.remove, size: 10, color: met ? KineticColors.onPrimary : KineticColors.onSurfaceVariant),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              fontFamily: KineticFonts.label,
              fontSize: 9,
              letterSpacing: 0.3,
              fontWeight: met ? FontWeight.w700 : FontWeight.w400,
              color: met ? KineticColors.onPrimary : KineticColors.onSurfaceVariant,
            ),
          ),
        ],
      ),
    );
  }
}

class PasswordValidation {
  const PasswordValidation._();

  static bool hasLength(String v) => v.length >= 8;
  static bool hasUpper(String v) => RegExp(r'[A-Z]').hasMatch(v);
  static bool hasDigit(String v) => RegExp(r'[0-9]').hasMatch(v);

  /// Returns an error message, or null if valid. Mirrors `validatePassword` in
  /// `register.tsx` / `reset-password.tsx`.
  static String? validate(String value) {
    if (value.length < 8) return 'Le mot de passe doit faire au moins 8 caractères.';
    if (!hasUpper(value)) return 'Le mot de passe doit contenir une majuscule.';
    if (!hasDigit(value)) return 'Le mot de passe doit contenir un chiffre.';
    return null;
  }
}
