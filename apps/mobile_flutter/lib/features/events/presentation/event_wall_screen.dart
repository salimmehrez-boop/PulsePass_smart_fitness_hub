import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:socket_io_client/socket_io_client.dart' as io;

import '../../../core/providers/core_providers.dart';
import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../auth/application/auth_controller.dart';
import '../application/events_providers.dart';

/// Port of `apps/mobile/src/app/events/[id]/wall.tsx` — socket.io realtime
/// wall (join via `wall:watch`, listen `event:wall:{new,like,delete,reply}`)
/// backed by cursor-paginated REST for history. The RN screen's
/// non-functional `CarpoolCard` teaser (no onPress handlers wired) is
/// intentionally omitted here — the real carpool flow lives at
/// `/events/:id/carpool`.
class EventWallScreen extends ConsumerStatefulWidget {
  const EventWallScreen({super.key, required this.eventId});

  final String eventId;

  @override
  ConsumerState<EventWallScreen> createState() => _EventWallScreenState();
}

class _EventWallScreenState extends ConsumerState<EventWallScreen> {
  final _compose = TextEditingController();
  String _sortBy = 'recent';
  List<Map<String, dynamic>> _posts = [];
  List<Map<String, dynamic>> _leaderboard = [];
  String? _nextCursor;
  bool _loading = true;
  io.Socket? _socket;

  @override
  void initState() {
    super.initState();
    _load();
    _connectSocket();
  }

  Future<void> _connectSocket() async {
    final socket = await ref.read(socketServiceProvider).connect();
    _socket = socket;
    socket.emit('wall:watch', widget.eventId);

    // Wall events are raw socket listeners (not the messaging-scoped `onNewMessage` helper).
    socket.on('event:wall:new', (data) {
      final post = Map<String, dynamic>.from(data as Map);
      if (post['eventId'] != widget.eventId) return;
      setState(() => _posts = [post, ..._posts]);
    });
    socket.on('event:wall:like', (data) {
      final payload = Map<String, dynamic>.from(data as Map);
      setState(() {
        _posts = _posts.map((p) {
          if (p['id'] == payload['postId']) return {...p, 'likes': payload['likes']};
          return p;
        }).toList();
      });
    });
    socket.on('event:wall:delete', (data) {
      final payload = Map<String, dynamic>.from(data as Map);
      setState(() => _posts.removeWhere((p) => p['id'] == payload['postId']));
    });
    socket.on('event:wall:reply', (data) {
      final payload = Map<String, dynamic>.from(data as Map);
      setState(() {
        _posts = _posts.map((p) {
          if (p['id'] != payload['postId']) return p;
          final replies = (p['replies'] as List? ?? []);
          return {...p, 'replies': [...replies, payload['reply']]};
        }).toList();
      });
    });
  }

  @override
  void dispose() {
    _socket?.off('event:wall:new');
    _socket?.off('event:wall:like');
    _socket?.off('event:wall:delete');
    _socket?.off('event:wall:reply');
    _socket?.emit('wall:unwatch', widget.eventId);
    _compose.dispose();
    super.dispose();
  }

  Future<void> _load({bool reset = true}) async {
    if (reset) setState(() => _loading = true);
    try {
      final results = await Future.wait([
        ref.read(eventsApiProvider).getWallPosts(widget.eventId, sortBy: _sortBy),
        ref.read(eventsApiProvider).getWallLeaderboard(widget.eventId),
      ]);
      final page = results[0] as Map<String, dynamic>;
      if (!mounted) return;
      setState(() {
        _posts = (page['posts'] as List).cast<Map<String, dynamic>>();
        _nextCursor = page['nextCursor'] as String?;
        _leaderboard = (results[1] as List).cast<Map<String, dynamic>>();
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _loadMore() async {
    if (_nextCursor == null) return;
    final page = await ref.read(eventsApiProvider).getWallPosts(widget.eventId, cursor: _nextCursor, sortBy: _sortBy);
    setState(() {
      _posts = [..._posts, ...(page['posts'] as List).cast<Map<String, dynamic>>()];
      _nextCursor = page['nextCursor'] as String?;
    });
  }

  Future<void> _post() async {
    final content = _compose.text.trim();
    if (content.isEmpty) return;
    _compose.clear();
    final post = await ref.read(eventsApiProvider).createWallPost(widget.eventId, content);
    setState(() => _posts = [post, ..._posts]);
  }

  @override
  Widget build(BuildContext context) {
    final myId = ref.watch(authControllerProvider).user?.id;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'MUR', showBack: true, onBack: () => context.pop()),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(KineticSpacing.md),
            child: Row(
              children: [
                for (final tab in const [('recent', 'Récent'), ('popular', 'Populaire'), ('organizer', 'Organisateur')]) ...[
                  ChoiceChip(
                    label: Text(tab.$2),
                    selected: _sortBy == tab.$1,
                    onSelected: (_) {
                      setState(() => _sortBy = tab.$1);
                      _load();
                    },
                    selectedColor: KineticColors.primary,
                    labelStyle: TextStyle(color: _sortBy == tab.$1 ? KineticColors.onPrimary : KineticColors.onSurfaceVariant),
                    backgroundColor: KineticColors.surfaceContainerLow,
                  ),
                  const SizedBox(width: 8),
                ],
              ],
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator(color: KineticColors.primary))
                : RefreshIndicator(
                    onRefresh: () => _load(),
                    child: ListView(
                      padding: const EdgeInsets.symmetric(horizontal: KineticSpacing.lg),
                      children: [
                        if (_leaderboard.isNotEmpty)
                          PPCard(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('TRAINING LEADERBOARD', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)),
                                const SizedBox(height: KineticSpacing.sm),
                                for (final entry in _leaderboard.take(3))
                                  Padding(
                                    padding: const EdgeInsets.symmetric(vertical: 2),
                                    child: Text(
                                      '${entry['firstName'] ?? ''} ${entry['lastName'] ?? ''} — ${entry['distanceKm']} km',
                                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        const SizedBox(height: KineticSpacing.md),
                        for (final post in _posts) ...[
                          _PostCard(post: post, isMine: post['author']?['id'] == myId, onDelete: () async {
                            await ref.read(eventsApiProvider).deleteWallPost(widget.eventId, post['id'] as String);
                            setState(() => _posts.removeWhere((p) => p['id'] == post['id']));
                          }, onLike: () async {
                            await ref.read(eventsApiProvider).likeWallPost(widget.eventId, post['id'] as String);
                          }),
                          const SizedBox(height: KineticSpacing.sm),
                        ],
                        if (_nextCursor != null)
                          Center(
                            child: TextButton(onPressed: _loadMore, child: const Text('Charger plus')),
                          ),
                        const SizedBox(height: KineticSpacing.lg),
                      ],
                    ),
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
                      controller: _compose,
                      maxLength: 2000,
                      style: AppTheme.textStyle(KineticTypographyVariant.body),
                      decoration: InputDecoration(
                        hintText: 'Écris un message...',
                        counterText: '',
                        filled: true,
                        fillColor: KineticColors.surfaceContainerLow,
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(KineticRadius.full), borderSide: BorderSide.none),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                      ),
                    ),
                  ),
                  IconButton(icon: const Icon(Icons.send, color: KineticColors.primary), onPressed: _post),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _PostCard extends StatelessWidget {
  const _PostCard({required this.post, required this.isMine, required this.onDelete, required this.onLike});

  final Map<String, dynamic> post;
  final bool isMine;
  final VoidCallback onDelete;
  final VoidCallback onLike;

  @override
  Widget build(BuildContext context) {
    final author = post['author'] as Map<String, dynamic>? ?? {};
    final name = '${author['firstName'] ?? ''} ${author['lastName'] ?? ''}'.trim();

    return PPCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(child: Text(name.isNotEmpty ? name : 'Sportif', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary))),
              if (isMine)
                IconButton(icon: const Icon(Icons.delete_outline, size: 18, color: KineticColors.error), onPressed: onDelete),
            ],
          ),
          Text(post['content'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body)),
          const SizedBox(height: 6),
          Row(
            children: [
              IconButton(
                icon: Icon(post['liked'] == true ? Icons.favorite : Icons.favorite_border, size: 18, color: KineticColors.primary),
                onPressed: onLike,
              ),
              Text('${post['likes'] ?? post['likeCount'] ?? 0}', style: AppTheme.textStyle(KineticTypographyVariant.caption)),
            ],
          ),
        ],
      ),
    );
  }
}
