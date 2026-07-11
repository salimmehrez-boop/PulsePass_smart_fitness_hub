import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/pass_api.dart';

part 'pass_providers.g.dart';

@riverpod
PassApi passApi(Ref ref) => PassApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> myRegistrations(Ref ref) =>
    ref.watch(passApiProvider).getMyRegistrations();
