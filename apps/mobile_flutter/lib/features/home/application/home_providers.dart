import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/home_api.dart';

part 'home_providers.g.dart';

@riverpod
HomeApi homeApi(Ref ref) => HomeApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<Map<String, dynamic>> wallet(Ref ref) => ref.watch(homeApiProvider).getWallet();

@riverpod
Future<List<Map<String, dynamic>>> homeBookings(Ref ref) =>
    ref.watch(homeApiProvider).getBookings();

@riverpod
Future<List<Map<String, dynamic>>> badges(Ref ref) => ref.watch(homeApiProvider).getBadges();
