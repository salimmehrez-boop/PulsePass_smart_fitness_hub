import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/activities_api.dart';

part 'activities_providers.g.dart';

@riverpod
ActivitiesApi activitiesApi(Ref ref) => ActivitiesApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> myActivities(Ref ref) =>
    ref.watch(activitiesApiProvider).getMyActivities();

@riverpod
Future<List<Map<String, dynamic>>> tournaments(Ref ref) =>
    ref.watch(activitiesApiProvider).getTournaments();
