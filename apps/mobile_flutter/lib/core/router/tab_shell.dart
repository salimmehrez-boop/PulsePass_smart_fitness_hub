import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

import '../../shared/widgets/pp_tab_bar.dart';

const _tabItems = [
  PPTabItem(label: 'Accueil', icon: Icons.home),
  PPTabItem(label: 'Salles', icon: Icons.explore),
  PPTabItem(label: 'Pass', icon: Icons.qr_code),
  PPTabItem(label: 'Réservations', icon: Icons.event_available),
  PPTabItem(label: 'Profil', icon: Icons.person),
];

const _companyTabItems = [
  PPTabItem(label: 'Pilotage', icon: Icons.dashboard),
  PPTabItem(label: 'Employés', icon: Icons.people),
  PPTabItem(label: 'Inviter', icon: Icons.person_add_alt_1),
  PPTabItem(label: 'Profil', icon: Icons.person),
];

const _gymTabItems = [
  PPTabItem(label: 'Activité', icon: Icons.dashboard),
  PPTabItem(label: 'Créneaux', icon: Icons.calendar_month),
  PPTabItem(label: 'Check-in', icon: Icons.qr_code_scanner),
  PPTabItem(label: 'Paiements', icon: Icons.payments),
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

class CompanyTabShell extends StatelessWidget {
  const CompanyTabShell({super.key, required this.navigationShell});
  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) =>
      _RoleTabShell(navigationShell: navigationShell, items: _companyTabItems);
}

class GymTabShell extends StatelessWidget {
  const GymTabShell({super.key, required this.navigationShell});
  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) =>
      _RoleTabShell(navigationShell: navigationShell, items: _gymTabItems);
}

class _RoleTabShell extends StatelessWidget {
  const _RoleTabShell({required this.navigationShell, required this.items});
  final StatefulNavigationShell navigationShell;
  final List<PPTabItem> items;

  @override
  Widget build(BuildContext context) => Scaffold(
    body: navigationShell,
    bottomNavigationBar: PPTabBar(
      items: items,
      currentIndex: navigationShell.currentIndex,
      onTap: (index) => navigationShell.goBranch(
        index,
        initialLocation: index == navigationShell.currentIndex,
      ),
    ),
  );
}
