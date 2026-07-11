import 'package:flutter/material.dart';
import 'package:flutter/services.dart' show HapticFeedback;

import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';

/// Port of `packages/ui/src/components/Button.tsx`.
enum PPButtonVariant { primary, secondary, ghost, danger }

enum PPButtonSize { sm, md, lg }

class PPButton extends StatelessWidget {
  const PPButton({
    super.key,
    required this.title,
    required this.onPressed,
    this.variant = PPButtonVariant.primary,
    this.size = PPButtonSize.md,
    this.loading = false,
    this.leftIcon,
    this.rightIcon,
  });

  final String title;
  final VoidCallback? onPressed;
  final PPButtonVariant variant;
  final PPButtonSize size;
  final bool loading;
  final Widget? leftIcon;
  final Widget? rightIcon;

  static const _background = {
    PPButtonVariant.primary: KineticColors.primary,
    PPButtonVariant.secondary: Colors.transparent,
    PPButtonVariant.ghost: Colors.transparent,
    PPButtonVariant.danger: Colors.transparent,
  };

  static const _border = {
    PPButtonVariant.primary: Colors.transparent,
    PPButtonVariant.secondary: KineticColors.primary,
    PPButtonVariant.ghost: Colors.transparent,
    PPButtonVariant.danger: KineticColors.error,
  };

  static const _text = {
    PPButtonVariant.primary: KineticColors.onPrimary,
    PPButtonVariant.secondary: KineticColors.primary,
    PPButtonVariant.ghost: KineticColors.onSurface,
    PPButtonVariant.danger: KineticColors.error,
  };

  static const _padding = {
    PPButtonSize.sm: (v: 8.0, h: 14.0, minH: 36.0),
    PPButtonSize.md: (v: 14.0, h: 24.0, minH: 48.0),
    PPButtonSize.lg: (v: 18.0, h: 32.0, minH: 56.0),
  };

  static const _textSize = {
    PPButtonSize.sm: 12.0,
    PPButtonSize.md: 14.0,
    PPButtonSize.lg: 16.0,
  };

  bool get _disabled => onPressed == null || loading;

  @override
  Widget build(BuildContext context) {
    final color = _text[variant]!;
    final padding = _padding[size]!;

    return Opacity(
      opacity: _disabled ? 0.5 : 1,
      child: Material(
        color: _background[variant],
        borderRadius: BorderRadius.circular(KineticRadius.full),
        child: InkWell(
          onTap: _disabled
              ? null
              : () {
                  HapticFeedback.lightImpact();
                  onPressed!();
                },
          borderRadius: BorderRadius.circular(KineticRadius.full),
          child: Container(
            constraints: BoxConstraints(minHeight: padding.minH, minWidth: 44),
            padding: EdgeInsets.symmetric(vertical: padding.v, horizontal: padding.h),
            decoration: BoxDecoration(
              border: Border.all(color: _border[variant]!),
              borderRadius: BorderRadius.circular(KineticRadius.full),
            ),
            child: Center(
              child: loading
                  ? SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2, color: color),
                    )
                  : Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        if (leftIcon != null) ...[leftIcon!, const SizedBox(width: 6)],
                        Text(
                          title.toUpperCase(),
                          style: AppTheme.textStyle(KineticTypographyVariant.label, color: color)
                              .copyWith(fontSize: _textSize[size], letterSpacing: 0.5),
                        ),
                        if (rightIcon != null) ...[const SizedBox(width: 6), rightIcon!],
                      ],
                    ),
            ),
          ),
        ),
      ),
    );
  }
}
