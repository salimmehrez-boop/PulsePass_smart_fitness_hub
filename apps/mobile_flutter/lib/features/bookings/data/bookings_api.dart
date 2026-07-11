import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/bookings.ts`, plus `openBuddySession`
/// from `buddy.ts` (used by the booking-confirm screen) and the
/// `/users/me/tickets` endpoint used by `my-tickets.tsx` (a different,
/// richer endpoint than the Phase 3 Pass tab's `/events/me/registrations`).
class BookingsApi {
  BookingsApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getBookings() async {
    final data = await _api.get('/bookings') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createBooking(String slotId) async {
    return await _api.post('/bookings', body: {'slotId': slotId}) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> cancelBooking(String bookingId) async {
    return await _api.patch('/bookings/$bookingId/cancel', body: {}) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> generateAccessPass(String bookingId) async {
    return await _api.get('/bookings/$bookingId/pass') as Map<String, dynamic>;
  }

  Future<void> openBuddySession(String bookingId) async {
    await _api.post('/buddy-sessions', body: {'bookingId': bookingId});
  }

  Future<List<Map<String, dynamic>>> getMyTickets() async {
    final data = await _api.get('/users/me/tickets') as Map<String, dynamic>;
    return (data['tickets'] as List).cast<Map<String, dynamic>>();
  }
}
