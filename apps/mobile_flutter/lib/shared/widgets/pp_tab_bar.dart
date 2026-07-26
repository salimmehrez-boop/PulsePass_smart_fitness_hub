import 'package:flutter/material.dart';

import '../../core/theme/tokens.dart';

class PPTabItem {
  const PPTabItem({required this.label, required this.icon});

  final String label;
  final IconData icon;
}

/// Port of `apps/mobile/src/components/CustomTabBar.tsx`. Consumed by the
/// `ShellRoute` bottom nav built in Phase 3 — the 6 tabs are:
/// Home / Explorer / Pass / Activités / Communauté / Profil.
class PPTabBar extends StatelessWidget {
  const PPTabBar({
    super.key,
    required this.items,
    required this.currentIndex,
    required this.onTap,
  });

  final List<PPTabItem> items;
  final int currentIndex;
  final ValueChanged<int> onTap;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: const BoxDecoration(
        color: KineticColors.background,
        border: Border(top: BorderSide(color: KineticColors.surfaceContainerHigh)),
      ),
      child: SafeArea(
        top: false,
        minimum: const EdgeInsets.only(top: 8),
        child: SizedBox(
          height: 56,
          child: Row(
            children: [
              for (var i = 0; i < items.length; i++)
                Expanded(child: _TabButton(item: items[i], focused: i == currentIndex, onTap: () => onTap(i))),
            ],
          ),
        ),
      ),
    );
  }
}

class _TabButton extends StatelessWidget {
  const _TabButton({required this.item, required this.focused, required this.onTap});

  final PPTabItem item;
  final bool focused;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = focused ? KineticColors.primary : KineticColors.onSurfaceVariant;

    return InkWell(
      onTap: onTap,
      child: Center(
        child: Container(
          width: double.infinity,
          margin: const EdgeInsets.symmetric(horizontal: 2),
          padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 5),
          decoration: BoxDecoration(
            color: focused
                ? KineticColors.surfaceContainerHigh
                : Colors.transparent,
            borderRadius: BorderRadius.circular(12),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(item.icon, size: 22, color: color),
              const SizedBox(height: 2),
              FittedBox(
                fit: BoxFit.scaleDown,
                child: Text(
                  item.label,
                  maxLines: 1,
                  softWrap: false,
                  style: TextStyle(
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.15,
                    color: color,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
