import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

/// Port of `apps/mobile/src/components/SelectableOption.tsx`.
class PPSelectableOption extends StatelessWidget {
  const PPSelectableOption({
    super.key,
    required this.label,
    required this.selected,
    required this.onTap,
    this.description,
  });

  final String label;
  final bool selected;
  final VoidCallback onTap;
  final String? description;

  static const _selectedBg = KineticColors.primaryContainer;
  static const _onVariant = KineticColors.onSurfaceVariant;
  static const _selectedDescription = KineticColors.primary;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? _selectedBg : KineticColors.surfaceContainerLow,
      borderRadius: BorderRadius.circular(KineticRadius.lg),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(KineticRadius.lg),
        child: Container(
          padding: const EdgeInsets.all(KineticSpacing.md),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(KineticRadius.lg),
            border: Border.all(
              color: selected
                  ? KineticColors.primary
                  : KineticColors.surfaceContainerHigh,
            ),
          ),
          child: Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      label,
                      style: TextStyle(
                        color: selected
                            ? KineticColors.primary
                            : KineticColors.onSurface,
                        fontFamily: KineticFonts.body,
                        fontSize: 16,
                        fontWeight: selected
                            ? FontWeight.w700
                            : FontWeight.w500,
                      ),
                    ),
                    if (description != null) ...[
                      const SizedBox(height: 2),
                      Text(
                        description!,
                        style: TextStyle(
                          color: selected ? _selectedDescription : _onVariant,
                          fontFamily: KineticFonts.body,
                          fontSize: 12,
                          height: 16 / 12,
                        ),
                      ),
                    ],
                  ],
                ),
              ),
              const SizedBox(width: 12),
              Icon(
                selected ? Icons.check_circle : Icons.chevron_right,
                size: 20,
                color: selected ? KineticColors.primary : _onVariant,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
