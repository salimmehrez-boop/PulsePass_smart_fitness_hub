import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/messaging_providers.dart';

/// Port of `apps/mobile/src/app/messages/index.tsx`.
class MessagesListScreen extends ConsumerWidget {
  const MessagesListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final conversationsAsync = ref.watch(conversationsProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'MESSAGES', showBack: true, onBack: () => context.pop()),
      body: conversationsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text('Impossible de charger tes messages.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (conversations) {
          if (conversations.isEmpty) {
            return Center(
              child: Text('Aucune conversation.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
            );
          }
          return RefreshIndicator(
            onRefresh: () async => ref.invalidate(conversationsProvider),
            child: ListView.separated(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              itemCount: conversations.length,
              separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
              itemBuilder: (context, i) {
                final c = conversations[i];
                final otherUser = c['otherUser'] as Map<String, dynamic>;
                final lastMessage = c['lastMessage'] as Map<String, dynamic>;
                final unreadCount = c['unreadCount'] as int;
                final name = '${otherUser['firstName'] ?? ''} ${otherUser['lastName'] ?? ''}'.trim();

                return PPCard(
                  onTap: () => context.push('/messages/${otherUser['id']}'),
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
                            Text(name.isNotEmpty ? name : 'Sportif', style: AppTheme.textStyle(KineticTypographyVariant.body)),
                            Text(
                              lastMessage['content'] as String,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                            ),
                          ],
                        ),
                      ),
                      if (unreadCount > 0)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
                          decoration: BoxDecoration(color: KineticColors.primary, borderRadius: BorderRadius.circular(KineticRadius.full)),
                          child: Text(
                            '$unreadCount',
                            style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onPrimary).copyWith(fontSize: 11),
                          ),
                        ),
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
