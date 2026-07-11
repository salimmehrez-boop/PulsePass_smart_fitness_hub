import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/network/moderation_api.dart';
import '../../../core/providers/core_providers.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../auth/application/auth_controller.dart';
import '../application/messaging_providers.dart';

/// Port of `apps/mobile/src/app/messages/[id].tsx`. `otherUserId` is the
/// route's `id` param (the peer's user id, not a conversation id) — matches
/// the RN route naming even though it reads oddly.
class MessageThreadScreen extends ConsumerStatefulWidget {
  const MessageThreadScreen({super.key, required this.otherUserId});

  final String otherUserId;

  @override
  ConsumerState<MessageThreadScreen> createState() => _MessageThreadScreenState();
}

class _MessageThreadScreenState extends ConsumerState<MessageThreadScreen> {
  final _input = TextEditingController();
  final _scrollController = ScrollController();
  List<Map<String, dynamic>> _messages = [];
  bool _loading = true;
  void Function()? _unsubscribe;

  @override
  void initState() {
    super.initState();
    _load();
    _connectSocket();
  }

  Future<void> _load() async {
    final messages = await ref.read(messagingApiProvider).getConversation(widget.otherUserId);
    if (!mounted) return;
    setState(() {
      _messages = messages;
      _loading = false;
    });
    _scrollToEnd();
  }

  Future<void> _connectSocket() async {
    await ref.read(socketServiceProvider).connect();
    _unsubscribe = ref.read(socketServiceProvider).onNewMessage((incoming) {
      if (incoming['senderId'] != widget.otherUserId) return;
      if (_messages.any((m) => m['id'] == incoming['id'])) return;
      setState(() => _messages = [..._messages, incoming]);
      _scrollToEnd();
    });
  }

  void _scrollToEnd() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.jumpTo(_scrollController.position.maxScrollExtent);
      }
    });
  }

  Future<void> _send() async {
    final content = _input.text.trim();
    if (content.isEmpty) return;
    _input.clear();
    try {
      final message = await ref.read(messagingApiProvider).sendMessage(widget.otherUserId, content);
      setState(() => _messages = [..._messages, message]);
      _scrollToEnd();
    } catch (_) {
      _input.text = content;
    }
  }

  Future<void> _showMenu() async {
    final action = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: KineticColors.surfaceContainer,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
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
      case 'report':
        await _showReportMenu();
      case 'block':
        await _confirmBlock();
    }
  }

  Future<void> _showReportMenu() async {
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
    await ref.read(moderationApiProvider).reportUser(widget.otherUserId, reason: reason);
  }

  Future<void> _confirmBlock() async {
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
    await ref.read(moderationApiProvider).blockUser(widget.otherUserId);
    if (mounted) context.pop();
  }

  @override
  void dispose() {
    _unsubscribe?.call();
    _input.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final myId = ref.watch(authControllerProvider).user?.id;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: 'CONVERSATION',
        showBack: true,
        onBack: () => context.pop(),
        rightIcon: Icons.more_vert,
        onRightAction: _showMenu,
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator(color: KineticColors.primary))
          : Column(
              children: [
                Expanded(
                  child: ListView.builder(
                    controller: _scrollController,
                    padding: const EdgeInsets.all(KineticSpacing.lg),
                    itemCount: _messages.length,
                    itemBuilder: (context, i) {
                      final m = _messages[i];
                      final isMine = m['senderId'] == myId;
                      return Align(
                        alignment: isMine ? Alignment.centerRight : Alignment.centerLeft,
                        child: Container(
                          margin: const EdgeInsets.only(bottom: KineticSpacing.sm),
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                          constraints: const BoxConstraints(maxWidth: 280),
                          decoration: BoxDecoration(
                            color: isMine ? KineticColors.primary : KineticColors.surfaceContainerLow,
                            borderRadius: BorderRadius.circular(KineticRadius.lg),
                          ),
                          child: Text(
                            m['content'] as String,
                            style: AppTheme.textStyle(
                              KineticTypographyVariant.body,
                              color: isMine ? KineticColors.onPrimary : KineticColors.onSurface,
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
                SafeArea(
                  top: false,
                  child: Padding(
                    padding: const EdgeInsets.all(KineticSpacing.md),
                    child: Row(
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _input,
                            style: AppTheme.textStyle(KineticTypographyVariant.body),
                            decoration: InputDecoration(
                              hintText: 'Écris un message...',
                              hintStyle: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
                              filled: true,
                              fillColor: KineticColors.surfaceContainerLow,
                              contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                              border: OutlineInputBorder(borderRadius: BorderRadius.circular(KineticRadius.full), borderSide: BorderSide.none),
                            ),
                            onSubmitted: (_) => _send(),
                          ),
                        ),
                        const SizedBox(width: KineticSpacing.sm),
                        IconButton(
                          icon: const Icon(Icons.send, color: KineticColors.primary),
                          onPressed: _send,
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
    );
  }
}
