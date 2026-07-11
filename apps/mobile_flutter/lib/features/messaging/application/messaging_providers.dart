import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/messaging_api.dart';

part 'messaging_providers.g.dart';

@riverpod
MessagingApi messagingApi(Ref ref) => MessagingApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> conversations(Ref ref) =>
    ref.watch(messagingApiProvider).getConversations();
