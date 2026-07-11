import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/explore_api.dart';

part 'explore_providers.g.dart';

@riverpod
ExploreApi exploreApi(Ref ref) => ExploreApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> facilities(Ref ref) => ref.watch(exploreApiProvider).getFacilities();
