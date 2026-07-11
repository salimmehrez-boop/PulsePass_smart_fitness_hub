import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/activity_detail_api.dart';

part 'activity_detail_providers.g.dart';

@riverpod
ActivityDetailApi activityDetailApi(Ref ref) =>
    ActivityDetailApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<Map<String, dynamic>> activity(Ref ref, String id) =>
    ref.watch(activityDetailApiProvider).getActivity(id);
