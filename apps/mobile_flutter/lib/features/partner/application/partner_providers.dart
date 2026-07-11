import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/partner_api.dart';

part 'partner_providers.g.dart';

@riverpod
PartnerApi partnerApi(Ref ref) => PartnerApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<Map<String, dynamic>> partnerDashboard(Ref ref) => ref.watch(partnerApiProvider).getDashboard();

@riverpod
Future<Map<String, dynamic>> partnerAnalytics(Ref ref, {int days = 30}) =>
    ref.watch(partnerApiProvider).getAnalytics(days: days);

@riverpod
Future<List<Map<String, dynamic>>> partnerSlots(Ref ref) => ref.watch(partnerApiProvider).getSlots();

@riverpod
Future<List<Map<String, dynamic>>> partnerCheckIns(Ref ref) => ref.watch(partnerApiProvider).getCheckIns();

@riverpod
Future<List<Map<String, dynamic>>> partnerPayouts(Ref ref) => ref.watch(partnerApiProvider).getPayouts();

@riverpod
Future<List<Map<String, dynamic>>> partnerFacilities(Ref ref) => ref.watch(partnerApiProvider).getFacilities();
