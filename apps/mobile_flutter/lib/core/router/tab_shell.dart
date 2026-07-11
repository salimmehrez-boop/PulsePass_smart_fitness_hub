import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../shared/widgets/pp_tab_bar.dart';

const _tabItems = [
  PPTabItem(label: 'Home', icon: Icons.home),
  PPTabItem(label: 'Explorer', icon: Icons.explore),
  PPTabItem(label: 'Pass', icon: Icons.qr_code),
  PPTabItem(label: 'Activités', icon: Icons.sports),
  PPTabItem(label: 'Communauté', icon: Icons.group),
  PPTabItem(label: 'Profil', icon: Icons.person),
];

/// The 6-tab shell, wiring [PPTabBar] to a [StatefulShellRoute] so each tab
/// keeps its own navigation stack — mirrors `apps/mobile/src/app/(tabs)/_layout.tsx`
/// (`Tabs` + `CustomTabBar`).
class TabShell extends StatelessWidget {
  const TabShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: PPTabBar(
        items: _tabItems,
        currentIndex: navigationShell.currentIndex,
        onTap: (index) => navigationShell.goBranch(
          index,
          initialLocation: index == navigationShell.currentIndex,
        ),
      ),
    );
  }
}
