import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/community_api.dart';

part 'community_providers.g.dart';

@riverpod
CommunityApi communityApi(Ref ref) => CommunityApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> buddySessions(Ref ref) =>
    ref.watch(communityApiProvider).getBuddySessions();
