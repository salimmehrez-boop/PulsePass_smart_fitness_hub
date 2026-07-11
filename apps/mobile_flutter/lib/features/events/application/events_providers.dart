import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/events_api.dart';

part 'events_providers.g.dart';

@riverpod
EventsApi eventsApi(Ref ref) => EventsApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<Map<String, dynamic>> event(Ref ref, String id) => ref.watch(eventsApiProvider).getEvent(id);
