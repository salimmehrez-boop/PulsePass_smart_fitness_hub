import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';

/// Port of `packages/ui/src/components/Typography.tsx`.
class PPTypography extends StatelessWidget {
  const PPTypography(
    this.text, {
    super.key,
    this.variant = KineticTypographyVariant.body,
    this.color,
    this.textAlign,
    this.maxLines,
    this.onTap,
  });

  final String text;
  final KineticTypographyVariant variant;
  final Color? color;
  final TextAlign? textAlign;
  final int? maxLines;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final style = KineticTypography.byVariant(variant);
    final displayText = style.uppercase ? text.toUpperCase() : text;

    final text_ = Text(
      displayText,
      style: AppTheme.textStyle(variant, color: color),
      textAlign: textAlign,
      maxLines: maxLines,
      overflow: maxLines != null ? TextOverflow.ellipsis : null,
    );

    if (onTap == null) return text_;
    return GestureDetector(onTap: onTap, child: text_);
  }
}
