import 'dart:io' show Platform;

import 'package:flutter/cupertino.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

/// HIG-aligned destructive-action confirmation: a `CupertinoActionSheet` on
/// iOS/macOS, a Material `AlertDialog` elsewhere. Returns `true` if the
/// destructive action was confirmed.
///
/// Not yet swept across every confirm dialog in the app (there are ~15+
/// call sites using plain `AlertDialog` from earlier phases) — applied here
/// to the most user-visible destructive flows as the representative Phase 9
/// pattern; the rest is a straightforward mechanical follow-up.
Future<bool> showAdaptiveConfirmDialog(
  BuildContext context, {
  required String title,
  String? message,
  required String confirmLabel,
  String cancelLabel = 'Annuler',
  bool destructive = true,
}) async {
  if (!kIsWeb && (Platform.isIOS || Platform.isMacOS)) {
    final result = await showCupertinoModalPopup<bool>(
      context: context,
      builder: (context) => CupertinoActionSheet(
        title: Text(title),
        message: message != null ? Text(message) : null,
        actions: [
          CupertinoActionSheetAction(
            isDestructiveAction: destructive,
            onPressed: () => Navigator.pop(context, true),
            child: Text(confirmLabel),
          ),
        ],
        cancelButton: CupertinoActionSheetAction(
          onPressed: () => Navigator.pop(context, false),
          child: Text(cancelLabel),
        ),
      ),
    );
    return result ?? false;
  }

  final result = await showDialog<bool>(
    context: context,
    builder: (context) => AlertDialog(
      backgroundColor: KineticColors.surfaceContainer,
      title: Text(title, style: const TextStyle(color: KineticColors.onSurface)),
      content: message != null
          ? Text(message, style: const TextStyle(color: KineticColors.onSurfaceVariant))
          : null,
      actions: [
        TextButton(onPressed: () => Navigator.pop(context, false), child: Text(cancelLabel)),
        TextButton(
          onPressed: () => Navigator.pop(context, true),
          child: Text(confirmLabel, style: destructive ? const TextStyle(color: KineticColors.error) : null),
        ),
      ],
    ),
  );
  return result ?? false;
}
