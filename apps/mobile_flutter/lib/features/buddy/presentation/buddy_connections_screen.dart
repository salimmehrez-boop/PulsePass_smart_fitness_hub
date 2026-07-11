import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
import '../application/buddy_providers.dart';

Map<String, dynamic> _otherUser(Map<String, dynamic> connection, String? myId) {
  return connection['requesterId'] == myId
      ? connection['addressee'] as Map<String, dynamic>
      : connection['requester'] as Map<String, dynamic>;
}

/// Port of `apps/mobile/src/app/buddy-connections/index.tsx`.
class BuddyConnectionsScreen extends ConsumerStatefulWidget {
  const BuddyConnectionsScreen({super.key});

  @override
  ConsumerState<BuddyConnectionsScreen> createState() => _BuddyConnectionsScreenState();
}

class _BuddyConnectionsScreenState extends ConsumerState<BuddyConnectionsScreen> with SingleTickerProviderStateMixin {
  late final TabController _tabController = TabController(length: 2, vsync: this);

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final myId = ref.watch(authControllerProvider).user?.id;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'MES BUDDIES',
        showBack: true,
        onBack: () => context.pop(),
        rightIcon: Icons.person_add,
        onRightAction: () => context.push('/buddy-connections/search'),
      ),
      body: Column(
        children: [
          TabBar(
            controller: _tabController,
            labelColor: KineticColors.primary,
            unselectedLabelColor: KineticColors.onSurfaceVariant,
            indicatorColor: KineticColors.primary,
            tabs: const [Tab(text: 'Buddies'), Tab(text: 'Demandes')],
          ),
          Expanded(
            child: TabBarView(
              controller: _tabController,
              children: [
                _BuddiesList(myId: myId),
                _RequestsList(myId: myId),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _BuddiesList extends ConsumerWidget {
  const _BuddiesList({required this.myId});

  final String? myId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final buddiesAsync = ref.watch(buddiesProvider);

    return buddiesAsync.when(
      loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
      error: (e, st) => Center(
        child: Text('Impossible de charger tes buddies.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
      ),
      data: (buddies) {
        if (buddies.isEmpty) {
          return Center(
            child: Text('Aucun buddy pour le moment.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
          );
        }
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(buddiesProvider),
          child: ListView.separated(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            itemCount: buddies.length,
            separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
            itemBuilder: (context, i) {
              final conn = buddies[i];
              final user = _otherUser(conn, myId);
              final name = '${user['firstName'] ?? ''} ${user['lastName'] ?? ''}'.trim();
              return PPCard(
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
                    Expanded(child: Text(name.isNotEmpty ? name : 'Sportif', style: AppTheme.textStyle(KineticTypographyVariant.body))),
                    IconButton(
                      icon: const Icon(Icons.person_remove_outlined, color: KineticColors.error),
                      onPressed: () async {
                        await ref.read(buddyApiProvider).remove(conn['id'] as String);
                        ref.invalidate(buddiesProvider);
                      },
                    ),
                  ],
                ),
              );
            },
          ),
        );
      },
    );
  }
}

class _RequestsList extends ConsumerWidget {
  const _RequestsList({required this.myId});

  final String? myId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final requestsAsync = ref.watch(buddyRequestsProvider);

    return requestsAsync.when(
      loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
      error: (e, st) => Center(
        child: Text('Impossible de charger tes demandes.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
      ),
      data: (requests) {
        if (requests.isEmpty) {
          return Center(
            child: Text('Aucune demande en attente.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
          );
        }
        return RefreshIndicator(
          onRefresh: () async => ref.invalidate(buddyRequestsProvider),
          child: ListView.separated(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            itemCount: requests.length,
            separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
            itemBuilder: (context, i) {
              final conn = requests[i];
              final user = _otherUser(conn, myId);
              final name = '${user['firstName'] ?? ''} ${user['lastName'] ?? ''}'.trim();
              return PPCard(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(name.isNotEmpty ? name : 'Sportif', style: AppTheme.textStyle(KineticTypographyVariant.body)),
                    if (conn['message'] != null) ...[
                      const SizedBox(height: 4),
                      Text(conn['message'] as String, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
                    ],
                    const SizedBox(height: KineticSpacing.sm),
                    Row(
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: () async {
                              await ref.read(buddyApiProvider).respond(conn['id'] as String, accept: false);
                              ref.invalidate(buddyRequestsProvider);
                            },
                            child: const Text('Refuser'),
                          ),
                        ),
                        const SizedBox(width: KineticSpacing.sm),
                        Expanded(
                          child: FilledButton(
                            style: FilledButton.styleFrom(backgroundColor: KineticColors.primary),
                            onPressed: () async {
                              await ref.read(buddyApiProvider).respond(conn['id'] as String, accept: true);
                              ref.invalidate(buddyRequestsProvider);
                              ref.invalidate(buddiesProvider);
                            },
                            child: const Text('Accepter', style: TextStyle(color: KineticColors.onPrimary)),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            },
          ),
        );
      },
    );
  }
}
