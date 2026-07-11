import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/buddy_api.dart';

part 'buddy_providers.g.dart';

@riverpod
BuddyApi buddyApi(Ref ref) => BuddyApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> buddies(Ref ref) => ref.watch(buddyApiProvider).getBuddies();

@riverpod
Future<List<Map<String, dynamic>>> buddyRequests(Ref ref) => ref.watch(buddyApiProvider).getRequests();
