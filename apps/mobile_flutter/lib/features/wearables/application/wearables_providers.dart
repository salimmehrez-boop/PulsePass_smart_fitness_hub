import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/network/health_service.dart';
import '../../../core/providers/core_providers.dart';
import '../data/wearables_api.dart';

part 'wearables_providers.g.dart';

@riverpod
WearablesApi wearablesApi(Ref ref) => WearablesApi(apiClient: ref.watch(apiClientProvider));

@Riverpod(keepAlive: true)
HealthService healthService(Ref ref) => HealthService();

@riverpod
Future<List<Map<String, dynamic>>> connectedWearables(Ref ref) =>
    ref.watch(wearablesApiProvider).getWearables();

@riverpod
Future<Map<String, dynamic>> healthScore(Ref ref) => ref.watch(wearablesApiProvider).getHealthScore();

@riverpod
Future<Map<String, dynamic>> stravaStatus(Ref ref) => ref.watch(wearablesApiProvider).getStravaStatus();
