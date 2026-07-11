import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/buddy_providers.dart';

/// Port of `apps/mobile/src/app/buddy-connections/search.tsx` (400ms debounce,
/// min 2 chars, optimistic connectionStatus updates).
class BuddySearchScreen extends ConsumerStatefulWidget {
  const BuddySearchScreen({super.key});

  @override
  ConsumerState<BuddySearchScreen> createState() => _BuddySearchScreenState();
}

class _BuddySearchScreenState extends ConsumerState<BuddySearchScreen> {
  final _query = TextEditingController();
  Timer? _debounce;
  List<Map<String, dynamic>> _results = [];
  bool _loading = false;

  @override
  void dispose() {
    _debounce?.cancel();
    _query.dispose();
    super.dispose();
  }

  void _onChanged(String value) {
    _debounce?.cancel();
    if (value.trim().length < 2) {
      setState(() => _results = []);
      return;
    }
    _debounce = Timer(const Duration(milliseconds: 400), () => _search(value.trim()));
  }

  Future<void> _search(String query) async {
    setState(() => _loading = true);
    try {
      final results = await ref.read(buddyApiProvider).searchUsers(query);
      if (mounted) setState(() => _results = results);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _sendRequest(int index) async {
    final user = _results[index];
    final connection = await ref.read(buddyApiProvider).sendRequest(user['id'] as String);
    setState(() {
      _results[index] = {...user, 'connectionStatus': 'PENDING_SENT', 'connectionId': connection['id']};
    });
  }

  Future<void> _acceptRequest(int index) async {
    final user = _results[index];
    await ref.read(buddyApiProvider).respond(user['connectionId'] as String, accept: true);
    setState(() {
      _results[index] = {...user, 'connectionStatus': 'ACCEPTED'};
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'RECHERCHER', showBack: true, onBack: () => context.pop()),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            child: TextField(
              controller: _query,
              onChanged: _onChanged,
              style: AppTheme.textStyle(KineticTypographyVariant.body),
              decoration: InputDecoration(
                hintText: 'Rechercher un sportif...',
                hintStyle: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
                prefixIcon: const Icon(Icons.search, color: KineticColors.onSurfaceVariant),
                filled: true,
                fillColor: KineticColors.surfaceContainerLow,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(KineticRadius.md),
                  borderSide: const BorderSide(color: KineticColors.surfaceContainerHigh),
                ),
              ),
            ),
          ),
          if (_loading) const Padding(padding: EdgeInsets.all(16), child: CircularProgressIndicator(color: KineticColors.primary)),
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.fromLTRB(KineticSpacing.lg, 0, KineticSpacing.lg, KineticSpacing.lg),
              itemCount: _results.length,
              separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
              itemBuilder: (context, i) {
                final user = _results[i];
                final name = '${user['firstName'] ?? ''} ${user['lastName'] ?? ''}'.trim();
                final status = user['connectionStatus'] as String;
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
                      _buildAction(status, i),
                    ],
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAction(String status, int index) {
    switch (status) {
      case 'NONE':
        return TextButton(onPressed: () => _sendRequest(index), child: const Text('Ajouter'));
      case 'PENDING_SENT':
        return Text('Envoyée', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant));
      case 'PENDING_RECEIVED':
        return TextButton(onPressed: () => _acceptRequest(index), child: const Text('Accepter'));
      case 'ACCEPTED':
        return const Icon(Icons.check_circle, color: KineticColors.success, size: 20);
      default:
        return const SizedBox.shrink();
    }
  }
}
