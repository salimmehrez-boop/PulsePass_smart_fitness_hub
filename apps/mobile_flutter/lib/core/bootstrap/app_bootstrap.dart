import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../features/auth/application/auth_controller.dart';
import '../../features/bookings/application/bookings_providers.dart';
import '../../features/explore/application/explore_providers.dart';
import '../../features/partner/application/partner_providers.dart';
import '../../features/wallet/application/wallet_providers.dart';
import '../providers/core_providers.dart';
import '../router/app_router.dart';

/// Mirrors the side effects wired into `AuthGuard` in
/// `apps/mobile/src/app/_layout.tsx`: once authenticated, request
/// notification permissions and start the geofencing watch (both gated
/// on auth state, both best-effort / non-blocking). Push-token registration
/// is intentionally omitted — see `NotificationsService`'s doc comment.
class AppBootstrap extends ConsumerStatefulWidget {
  const AppBootstrap({super.key, required this.child});

  final Widget child;

  @override
  ConsumerState<AppBootstrap> createState() => _AppBootstrapState();
}

class _AppBootstrapState extends ConsumerState<AppBootstrap> {
  bool _started = false;

  @override
  Widget build(BuildContext context) {
    ref.listen(authControllerProvider, (previous, next) {
      if (previous?.user?.id != next.user?.id) {
        // Role switching is common during pilot demos. Do not let facility or
        // slot responses from the previous account survive the transition.
        ref.invalidate(facilitiesProvider);
        ref.invalidate(facilityDetailProvider);
        ref.invalidate(facilitySlotsProvider);
        ref.invalidate(myBookingsProvider);
        ref.invalidate(walletBalanceProvider);
        ref.invalidate(transactionsProvider);
        ref.invalidate(partnerDashboardProvider);
        ref.invalidate(partnerSlotsProvider);
        ref.invalidate(partnerCheckInsProvider);
        ref.invalidate(partnerPayoutsProvider);
      }
      if (next.isAuthenticated && !_started) {
        _started = true;
        _start();
      }
      if (!next.isAuthenticated && _started) {
        _started = false;
        ref.read(geofencingServiceProvider).stopWatching();
      }
    });
    return widget.child;
  }

  Future<void> _start() async {
    final notifications = ref.read(notificationsServiceProvider);
    await notifications.init(
      onNotificationTap: (payload) {
        if (payload != null) {
          final router = ref.read(appRouterProvider);
          router.push(payload);
        }
      },
    );
    await notifications.requestPermissions();

    final geofencing = ref.read(geofencingServiceProvider);
    final granted = await geofencing.requestPermissions();
    if (!granted) return;

    try {
      final bookings = await ref.read(bookingsApiProvider).getBookings();
      final now = DateTime.now();
      final eligible = bookings.where((b) {
        if (b['status'] != 'CONFIRMED') return false;
        final startAt = DateTime.tryParse(
          b['slot']?['startAt'] as String? ?? '',
        );
        if (startAt == null) return false;
        return startAt.isAfter(now) &&
            startAt.difference(now) <= const Duration(hours: 2);
      }).toList();

      if (eligible.isNotEmpty) {
        await geofencing.startWatching(
          bookings: eligible,
          notifications: notifications,
        );
      }
    } catch (_) {
      // Best-effort — geofencing setup shouldn't block app usage.
    }
  }
}
