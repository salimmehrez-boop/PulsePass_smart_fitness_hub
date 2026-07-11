import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

/// Port of `packages/ui/src/components/Icon.tsx`. The RN version took a
/// `MaterialIcons` name string; here we take `IconData` directly (idiomatic
/// Flutter — `Icons.home` etc.) instead of a string->IconData lookup table.
class PPIcon extends StatelessWidget {
  const PPIcon(this.icon, {super.key, this.size = 24, this.color});

  final IconData icon;
  final double size;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    return Icon(icon, size: size, color: color ?? KineticColors.onSurface);
  }
}
