import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/community_providers.dart';

/// Port of `apps/mobile/src/app/(tabs)/community.tsx` (buddy sessions feed).
/// Block/report actions and buddy-connections management are Phase 4.
class CommunityScreen extends ConsumerWidget {
  const CommunityScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final sessionsAsync = ref.watch(buddySessionsProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'COMMUNAUTÉ',
        rightIcon: Icons.person_search,
        onRightAction: () => context.push('/buddy-connections'),
      ),
      body: sessionsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text('Impossible de charger la communauté.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (sessions) {
          if (sessions.isEmpty) {
            return Center(
              child: Text(
                'Aucune session ouverte pour le moment.',
                style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
              ),
            );
          }
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(buddySessionsProvider),
            child: ListView.separated(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              itemCount: sessions.length,
              separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
              itemBuilder: (context, i) {
                final s = sessions[i];
                final user = s['user'] as Map<String, dynamic>;
                final slot = s['slot'] as Map<String, dynamic>;
                final facility = slot['facility'] as Map<String, dynamic>;
                final name = [user['firstName'], user['lastName']].where((n) => n != null).join(' ');

                return PPCard(
                  onTap: () => context.push('/buddy-sessions'),
                  child: Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: KineticColors.surfaceContainerHigh,
                        child: Text(
                          name.isNotEmpty ? name[0].toUpperCase() : '?',
                          style: AppTheme.textStyle(KineticTypographyVariant.title, color: KineticColors.primary),
                        ),
                      ),
                      const SizedBox(width: KineticSpacing.md),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(name.isNotEmpty ? name : 'Sportif', style: AppTheme.textStyle(KineticTypographyVariant.title)),
                            Text(
                              '${slot['activityType']} · ${facility['name']}',
                              style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                            ),
                          ],
                        ),
                      ),
                      const Icon(Icons.chevron_right, color: KineticColors.onSurfaceVariant),
                    ],
                  ),
                );
              },
            ),
          );
        },
      ),
    );
  }
}
