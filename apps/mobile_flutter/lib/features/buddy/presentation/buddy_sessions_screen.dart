import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/moderation_api.dart';
import '../../../core/providers/core_providers.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../community/application/community_providers.dart';

/// Port of `apps/mobile/src/app/buddy-sessions.tsx` — available workout
/// buddy sessions, with long-press Contacter/Signaler/Bloquer actions.
class BuddySessionsScreen extends ConsumerStatefulWidget {
  const BuddySessionsScreen({super.key});

  @override
  ConsumerState<BuddySessionsScreen> createState() => _BuddySessionsScreenState();
}

class _BuddySessionsScreenState extends ConsumerState<BuddySessionsScreen> {
  List<Map<String, dynamic>>? _sessions;

  Future<void> _load() async {
    final sessions = await ref.read(communityApiProvider).getBuddySessions();
    if (mounted) setState(() => _sessions = sessions);
  }

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _showActions(Map<String, dynamic> session) async {
    final userId = session['user']['id'] as String;
    final action = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: KineticColors.surfaceContainer,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.message, color: KineticColors.onSurface),
              title: const Text('Contacter', style: TextStyle(color: KineticColors.onSurface)),
              onTap: () => Navigator.pop(context, 'contact'),
            ),
            ListTile(
              leading: const Icon(Icons.flag_outlined, color: KineticColors.onSurface),
              title: const Text('Signaler', style: TextStyle(color: KineticColors.onSurface)),
              onTap: () => Navigator.pop(context, 'report'),
            ),
            ListTile(
              leading: const Icon(Icons.block, color: KineticColors.error),
              title: const Text('Bloquer', style: TextStyle(color: KineticColors.error)),
              onTap: () => Navigator.pop(context, 'block'),
            ),
          ],
        ),
      ),
    );

    if (!mounted) return;
    switch (action) {
      case 'contact':
        context.push('/messages/$userId');
      case 'report':
        await _showReportMenu(userId);
      case 'block':
        await _confirmBlock(userId);
    }
  }

  Future<void> _showReportMenu(String userId) async {
    final reason = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: KineticColors.surfaceContainer,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            for (final entry in reportReasons.entries)
              ListTile(
                title: Text(entry.value, style: const TextStyle(color: KineticColors.onSurface)),
                onTap: () => Navigator.pop(context, entry.key),
              ),
          ],
        ),
      ),
    );
    if (reason == null || !mounted) return;
    await ref.read(moderationApiProvider).reportUser(userId, reason: reason);
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Signalement envoyé')));
    }
  }

  Future<void> _confirmBlock(String userId) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        backgroundColor: KineticColors.surfaceContainer,
        title: const Text('Bloquer cet utilisateur ?', style: TextStyle(color: KineticColors.onSurface)),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Annuler')),
          TextButton(onPressed: () => Navigator.pop(context, true), child: const Text('Bloquer')),
        ],
      ),
    );
    if (confirmed != true) return;
    await ref.read(moderationApiProvider).blockUser(userId);
    setState(() => _sessions?.removeWhere((s) => s['user']['id'] == userId));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'BUDDY SESSIONS', showBack: true, onBack: () => context.pop()),
      body: _sessions == null
          ? const Center(child: CircularProgressIndicator(color: KineticColors.primary))
          : _sessions!.isEmpty
              ? Center(
                  child: Text(
                    'Aucune session ouverte pour le moment.',
                    style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView.separated(
                    padding: const EdgeInsets.all(KineticSpacing.lg),
                    itemCount: _sessions!.length,
                    separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
                    itemBuilder: (context, i) {
                      final s = _sessions![i];
                      final user = s['user'] as Map<String, dynamic>;
                      final slot = s['slot'] as Map<String, dynamic>;
                      final facility = slot['facility'] as Map<String, dynamic>;
                      final name = '${user['firstName'] ?? ''} ${user['lastName'] ?? ''}'.trim();

                      return PPCard(
                        onTap: () => context.push('/messages/${user['id']}'),
                        child: GestureDetector(
                          onLongPress: () => _showActions(s),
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
                              Text(
                                'Contacter →',
                                style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary).copyWith(fontSize: 11),
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
    );
  }
}
