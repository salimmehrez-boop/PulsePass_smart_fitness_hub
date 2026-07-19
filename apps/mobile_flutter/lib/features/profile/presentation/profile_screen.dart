import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';

/// Port of `apps/mobile/src/app/(tabs)/profile.tsx` (profile summary + settings entry).
/// Editing screens (`edit-profile`, `edit-fitness`) land in Phase 9.
class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final user = ref.watch(authControllerProvider).user;
    final name = [
      user?.firstName,
      user?.lastName,
    ].where((n) => n != null && n.isNotEmpty).join(' ');

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'PROFIL'),
      body: ListView(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        children: [
          PPCard(
            child: Row(
              children: [
                CircleAvatar(
                  radius: 28,
                  backgroundColor: KineticColors.primary,
                  child: Text(
                    (name.isNotEmpty ? name : user?.email ?? '?')[0]
                        .toUpperCase(),
                    style: AppTheme.textStyle(
                      KineticTypographyVariant.headline,
                      color: KineticColors.onPrimary,
                    ),
                  ),
                ),
                const SizedBox(width: KineticSpacing.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name.isNotEmpty ? name : 'Sportif',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.title,
                        ),
                      ),
                      Text(
                        user?.email ?? '',
                        style: AppTheme.textStyle(
                          KineticTypographyVariant.caption,
                          color: KineticColors.onSurfaceVariant,
                        ),
                      ),
                      if (user?.organization != null)
                        Text(
                          user!.organization!.name,
                          style: AppTheme.textStyle(
                            KineticTypographyVariant.label,
                            color: KineticColors.primary,
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: KineticSpacing.lg),
          _MenuItem(
            icon: Icons.edit,
            label: 'Modifier le profil',
            onTap: () => context.push('/edit-profile'),
          ),
          if (user?.isEmployee == true) ...[
            _MenuItem(
              icon: Icons.account_balance_wallet,
              label: 'Historique du wallet',
              onTap: () => context.push('/wallet-history'),
            ),
            _MenuItem(
              icon: Icons.confirmation_num,
              label: 'Mes réservations',
              onTap: () => context.push('/my-bookings'),
            ),
          ],
          if (user?.isCompany == true)
            _MenuItem(
              icon: Icons.privacy_tip,
              label: 'Confidentialité des employés',
              onTap: () => _showPrivacy(context),
            ),
          if (user?.isGym == true) ...[
            _MenuItem(
              icon: Icons.store,
              label: 'Paramètres des salles',
              onTap: () => context.push('/partner/facilities'),
            ),
            _MenuItem(
              icon: Icons.analytics,
              label: 'Analyses détaillées',
              onTap: () => context.push('/partner/analytics'),
            ),
          ],
          const SizedBox(height: KineticSpacing.lg),
          _MenuItem(
            icon: Icons.logout,
            label: 'Se déconnecter',
            danger: true,
            onTap: () async {
              await ref.read(authControllerProvider.notifier).logout();
            },
          ),
        ],
      ),
    );
  }

  void _showPrivacy(BuildContext context) {
    showDialog<void>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Confidentialité'),
        content: const Text(
          'L’entreprise accède uniquement aux données agrégées de participation et de coût. '
          'Les activités et données fitness individuelles restent privées.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Fermer'),
          ),
        ],
      ),
    );
  }
}

class _MenuItem extends StatelessWidget {
  const _MenuItem({
    required this.icon,
    required this.label,
    required this.onTap,
    this.danger = false,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final bool danger;

  @override
  Widget build(BuildContext context) {
    final color = danger ? KineticColors.error : KineticColors.onSurface;
    return Padding(
      padding: const EdgeInsets.only(bottom: KineticSpacing.sm),
      child: PPCard(
        onTap: onTap,
        child: Row(
          children: [
            Icon(icon, color: color, size: 20),
            const SizedBox(width: KineticSpacing.md),
            Expanded(
              child: Text(
                label,
                style: AppTheme.textStyle(
                  KineticTypographyVariant.body,
                  color: color,
                ),
              ),
            ),
            if (!danger)
              const Icon(
                Icons.chevron_right,
                color: KineticColors.onSurfaceVariant,
              ),
          ],
        ),
      ),
    );
  }
}
