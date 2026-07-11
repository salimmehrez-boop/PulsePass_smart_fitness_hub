import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/bookings_api.dart';
import '../data/facility_api.dart';

part 'bookings_providers.g.dart';

@riverpod
BookingsApi bookingsApi(Ref ref) => BookingsApi(apiClient: ref.watch(apiClientProvider));

@riverpod
FacilityApi facilityApi(Ref ref) => FacilityApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> myBookings(Ref ref) => ref.watch(bookingsApiProvider).getBookings();

@riverpod
Future<List<Map<String, dynamic>>> myTickets(Ref ref) => ref.watch(bookingsApiProvider).getMyTickets();

@riverpod
Future<Map<String, dynamic>> facilityDetail(Ref ref, String id) => ref.watch(facilityApiProvider).getFacility(id);

@riverpod
Future<List<Map<String, dynamic>>> facilitySlots(Ref ref, String id) =>
    ref.watch(facilityApiProvider).getFacilitySlots(id);

@riverpod
Future<Map<String, dynamic>> slot(Ref ref, String facilityId, String slotId) =>
    ref.watch(facilityApiProvider).getSlot(facilityId, slotId);
