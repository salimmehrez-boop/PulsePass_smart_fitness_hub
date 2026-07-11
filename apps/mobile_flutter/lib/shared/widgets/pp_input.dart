import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../core/theme/tokens.dart';

/// Port of `packages/ui/src/components/Input.tsx`.
class PPInput extends StatefulWidget {
  const PPInput({
    super.key,
    required this.controller,
    this.label,
    this.placeholder,
    this.error,
    this.obscureText = false,
    this.keyboardType,
    this.textCapitalization = TextCapitalization.sentences,
    this.multiline = false,
    this.enabled = true,
    this.textInputAction,
    this.onSubmitted,
    this.autofillHints,
    this.suffixIcon,
  });

  final TextEditingController controller;
  final String? label;
  final String? placeholder;
  final String? error;
  final bool obscureText;
  final TextInputType? keyboardType;
  final TextCapitalization textCapitalization;
  final bool multiline;
  final bool enabled;
  final TextInputAction? textInputAction;
  final ValueChanged<String>? onSubmitted;
  final Iterable<String>? autofillHints;
  final Widget? suffixIcon;

  @override
  State<PPInput> createState() => _PPInputState();
}

class _PPInputState extends State<PPInput> {
  bool _focused = false;

  @override
  Widget build(BuildContext context) {
    final borderColor = widget.error != null
        ? KineticColors.error
        : _focused
            ? KineticColors.primary
            : KineticColors.surfaceContainerHigh;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (widget.label != null) ...[
          Text(
            widget.label!.toUpperCase(),
            style: AppTheme.textStyle(
              KineticTypographyVariant.label,
              color: KineticColors.onSurfaceVariant,
            ).copyWith(fontSize: 11),
          ),
          const SizedBox(height: KineticSpacing.xs),
        ],
        Focus(
          onFocusChange: (focused) => setState(() => _focused = focused),
          child: TextField(
            controller: widget.controller,
            obscureText: widget.obscureText,
            keyboardType: widget.keyboardType,
            textCapitalization: widget.textCapitalization,
            maxLines: widget.multiline ? null : 1,
            minLines: widget.multiline ? 4 : 1,
            enabled: widget.enabled,
            textInputAction: widget.textInputAction,
            onSubmitted: widget.onSubmitted,
            autofillHints: widget.autofillHints,
            style: AppTheme.textStyle(KineticTypographyVariant.body),
            decoration: InputDecoration(
              hintText: widget.placeholder,
              hintStyle: AppTheme.textStyle(
                KineticTypographyVariant.body,
                color: KineticColors.onSurfaceVariant,
              ),
              filled: true,
              fillColor: KineticColors.surfaceContainerLow,
              suffixIcon: widget.suffixIcon,
              contentPadding: const EdgeInsets.all(KineticSpacing.md),
              constraints: BoxConstraints(minHeight: widget.multiline ? 96 : 48),
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(KineticRadius.md),
                borderSide: BorderSide(color: borderColor),
              ),
              enabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(KineticRadius.md),
                borderSide: BorderSide(color: borderColor),
              ),
              focusedBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(KineticRadius.md),
                borderSide: const BorderSide(color: KineticColors.primary),
              ),
              disabledBorder: OutlineInputBorder(
                borderRadius: BorderRadius.circular(KineticRadius.md),
                borderSide: BorderSide(color: borderColor.withValues(alpha: 0.5)),
              ),
            ),
          ),
        ),
        if (widget.error != null) ...[
          const SizedBox(height: KineticSpacing.xs),
          Text(
            widget.error!,
            style: AppTheme.textStyle(
              KineticTypographyVariant.caption,
              color: KineticColors.error,
            ),
          ),
        ],
      ],
    );
  }
}
