import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../features/auth/application/auth_controller.dart';
import '../../features/auth/presentation/forgot_password_screen.dart';
import '../../features/auth/presentation/login_screen.dart';
import '../../features/auth/presentation/onboarding_activities_screen.dart';
import '../../features/auth/presentation/onboarding_frequency_screen.dart';
import '../../features/auth/presentation/onboarding_goals_screen.dart';
import '../../features/auth/presentation/onboarding_level_screen.dart';
import '../../features/auth/presentation/register_screen.dart';
import '../../features/auth/presentation/reset_password_screen.dart';
import '../../features/auth/presentation/verify_email_screen.dart';
import '../../features/auth/presentation/welcome_screen.dart';
import '../../features/activities/presentation/activity_detail_screen.dart';
import '../../features/activities/presentation/activity_participants_screen.dart';
import '../../features/activities/presentation/create_activity_screen.dart';
import '../../features/bookings/presentation/access_pass_screen.dart';
import '../../features/bookings/presentation/booking_confirm_screen.dart';
import '../../features/bookings/presentation/facility_detail_screen.dart';
import '../../features/bookings/presentation/my_bookings_screen.dart';
import '../../features/bookings/presentation/my_tickets_screen.dart';
import '../../features/buddy/presentation/buddy_connections_screen.dart';
import '../../features/buddy/presentation/buddy_search_screen.dart';
import '../../features/buddy/presentation/buddy_sessions_screen.dart';
import '../../features/company/presentation/company_dashboard_screen.dart';
import '../../features/company/presentation/company_employees_screen.dart';
import '../../features/company/presentation/company_invitation_screen.dart';
import '../../features/events/presentation/event_carpool_screen.dart';
import '../../features/events/presentation/event_detail_screen.dart';
import '../../features/events/presentation/event_pass_screen.dart';
import '../../features/events/presentation/event_register_screen.dart';
import '../../features/events/presentation/event_training_pack_screen.dart';
import '../../features/events/presentation/event_wall_screen.dart';
import '../../features/explore/presentation/explore_screen.dart';
import '../../features/home/presentation/home_screen.dart';
import '../../features/messaging/presentation/message_thread_screen.dart';
import '../../features/messaging/presentation/messages_list_screen.dart';
import '../../features/partner/presentation/partner_analytics_screen.dart';
import '../../features/partner/presentation/partner_check_in_screen.dart';
import '../../features/partner/presentation/partner_check_ins_screen.dart';
import '../../features/partner/presentation/partner_dashboard_screen.dart';
import '../../features/partner/presentation/partner_facilities_screen.dart';
import '../../features/partner/presentation/partner_payouts_screen.dart';
import '../../features/partner/presentation/partner_slots_screen.dart';
import '../../features/pass/presentation/pass_screen.dart';
import '../../features/profile/presentation/edit_fitness_screen.dart';
import '../../features/profile/presentation/edit_profile_screen.dart';
import '../../features/profile/presentation/profile_screen.dart';
import '../../features/tournaments/presentation/tournament_create_screen.dart';
import '../../features/tournaments/presentation/tournament_detail_screen.dart';
import '../../features/tournaments/presentation/tournament_score_screen.dart';
import '../../features/tournaments/presentation/tournaments_list_screen.dart';
import '../../features/wallet/presentation/checkout_screen.dart';
import '../../features/wallet/presentation/purchase_credits_screen.dart';
import '../../features/wallet/presentation/purchase_success_screen.dart';
import '../../features/wallet/presentation/wallet_history_screen.dart';
import '../../features/wearables/presentation/strava_screen.dart';
import '../../features/wearables/presentation/wearables_screen.dart';
import '../../shared/widgets/not_found_screen.dart';
import '../../shared/widgets/splash_screen.dart';
import 'auth_refresh_notifier.dart';
import 'tab_shell.dart';

part 'app_router.g.dart';

/// Routes reachable without being authenticated, mirroring the `(auth)` route
/// group in `apps/mobile/src/app/_layout.tsx`. Everything else is protected:
/// `verify-email` and `onboarding/*` additionally require a logged-in (but
/// possibly unverified/incomplete-profile) user, matching the RN flow where
/// `register.tsx` calls `loginSuccess` before navigating to `/verify-email`.
const _unauthRoutes = {
  '/',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
};

String _homeForPortal(String? portalRole) => switch (portalRole) {
  'COMPANY' => '/company/dashboard',
  'GYM' => '/gym/dashboard',
  _ => '/home',
};

/// Auth-gated routing, mirroring `apps/mobile/src/app/_layout.tsx`'s
/// `AuthGuard`: loading -> splash; unauthenticated on a protected route ->
/// `/`; authenticated on an unauth-only route -> `/home`.
///
/// `/home` is a placeholder for the 6-tab `ShellRoute` built in Phase 3.
@Riverpod(keepAlive: true)
GoRouter appRouter(Ref ref) {
  final refreshNotifier = AuthRefreshNotifier(ref);
  ref.onDispose(refreshNotifier.dispose);

  return GoRouter(
    initialLocation: '/',
    refreshListenable: refreshNotifier,
    errorBuilder: (context, state) => const NotFoundScreen(),
    redirect: (context, state) {
      final auth = ref.read(authControllerProvider);
      final loggedIn = auth.isAuthenticated;
      final atUnauthRoute = _unauthRoutes.contains(state.matchedLocation);
      final location = state.matchedLocation;
      final portalRole = auth.user?.portalRole;

      if (auth.isLoading) return null;
      if (!loggedIn && !atUnauthRoute) return '/';
      if (loggedIn && atUnauthRoute) return _homeForPortal(portalRole);
      if (loggedIn &&
          portalRole == 'COMPANY' &&
          !location.startsWith('/company') &&
          location != '/edit-profile') {
        return '/company/dashboard';
      }
      if (loggedIn &&
          portalRole == 'GYM' &&
          !location.startsWith('/gym') &&
          !location.startsWith('/partner') &&
          location != '/edit-profile') {
        return '/gym/dashboard';
      }
      if (loggedIn &&
          portalRole == 'EMPLOYEE' &&
          (location.startsWith('/company') ||
              location.startsWith('/gym') ||
              location.startsWith('/partner'))) {
        return '/home';
      }
      return null;
    },
    routes: [
      GoRoute(path: '/', builder: (context, state) => const _RootRoute()),
      GoRoute(path: '/login', builder: (context, state) => const LoginScreen()),
      GoRoute(
        path: '/register',
        builder: (context, state) => RegisterScreen(
          invitationToken: state.uri.queryParameters['invitationToken'],
          invitedEmail: state.uri.queryParameters['email'],
        ),
      ),
      GoRoute(
        path: '/forgot-password',
        builder: (context, state) => const ForgotPasswordScreen(),
      ),
      GoRoute(
        path: '/reset-password',
        builder: (context, state) =>
            ResetPasswordScreen(token: state.uri.queryParameters['token']),
      ),
      GoRoute(
        path: '/verify-email',
        builder: (context, state) => const VerifyEmailScreen(),
      ),
      GoRoute(
        path: '/onboarding/goals',
        builder: (context, state) => const OnboardingGoalsScreen(),
      ),
      GoRoute(
        path: '/onboarding/activities',
        builder: (context, state) => const OnboardingActivitiesScreen(),
      ),
      GoRoute(
        path: '/onboarding/level',
        builder: (context, state) => const OnboardingLevelScreen(),
      ),
      GoRoute(
        path: '/onboarding/frequency',
        builder: (context, state) => const OnboardingFrequencyScreen(),
      ),
      GoRoute(
        path: '/activities/create',
        builder: (context, state) => const CreateActivityScreen(),
      ),
      GoRoute(
        path: '/activities/:id',
        builder: (context, state) =>
            ActivityDetailScreen(activityId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/activities/:id/participants',
        builder: (context, state) =>
            ActivityParticipantsScreen(activityId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/buddy-connections',
        builder: (context, state) => const BuddyConnectionsScreen(),
      ),
      GoRoute(
        path: '/buddy-connections/search',
        builder: (context, state) => const BuddySearchScreen(),
      ),
      GoRoute(
        path: '/buddy-sessions',
        builder: (context, state) => const BuddySessionsScreen(),
      ),
      GoRoute(
        path: '/messages',
        builder: (context, state) => const MessagesListScreen(),
      ),
      GoRoute(
        path: '/messages/:id',
        builder: (context, state) =>
            MessageThreadScreen(otherUserId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/events/:id',
        builder: (context, state) =>
            EventDetailScreen(eventId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/events/:id/register',
        builder: (context, state) =>
            EventRegisterScreen(eventId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/events/:id/pass',
        builder: (context, state) =>
            EventPassScreen(eventId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/events/:id/wall',
        builder: (context, state) =>
            EventWallScreen(eventId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/events/:id/carpool',
        builder: (context, state) =>
            EventCarpoolScreen(eventId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/events/:id/training-pack',
        builder: (context, state) =>
            EventTrainingPackScreen(eventId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/tournaments',
        builder: (context, state) => const TournamentsListScreen(),
      ),
      GoRoute(
        path: '/tournaments/create',
        builder: (context, state) => const TournamentCreateScreen(),
      ),
      GoRoute(
        path: '/tournaments/:id',
        builder: (context, state) =>
            TournamentDetailScreen(tournamentId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/tournaments/:id/score',
        builder: (context, state) =>
            TournamentScoreScreen(tournamentId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/purchase-credits',
        builder: (context, state) => const PurchaseCreditsScreen(),
      ),
      GoRoute(
        path: '/checkout',
        builder: (context, state) =>
            CheckoutScreen(packageId: state.uri.queryParameters['packageId']!),
      ),
      GoRoute(
        path: '/purchase-success',
        builder: (context, state) => const PurchaseSuccessScreen(),
      ),
      GoRoute(
        path: '/wallet-history',
        builder: (context, state) => const WalletHistoryScreen(),
      ),
      GoRoute(
        path: '/my-tickets',
        builder: (context, state) => const MyTicketsScreen(),
      ),
      GoRoute(
        path: '/my-bookings',
        builder: (context, state) => const MyBookingsScreen(),
      ),
      GoRoute(
        path: '/facility/:id',
        builder: (context, state) =>
            FacilityDetailScreen(facilityId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/booking/:id',
        builder: (context, state) => BookingConfirmScreen(
          slotId: state.pathParameters['id']!,
          facilityId: state.uri.queryParameters['facilityId']!,
        ),
      ),
      GoRoute(
        path: '/access-pass/:id',
        builder: (context, state) =>
            AccessPassScreen(bookingId: state.pathParameters['id']!),
      ),
      GoRoute(
        path: '/edit-profile',
        builder: (context, state) => const EditProfileScreen(),
      ),
      GoRoute(
        path: '/edit-fitness',
        builder: (context, state) => const EditFitnessScreen(),
      ),
      GoRoute(
        path: '/wearables',
        builder: (context, state) => const WearablesScreen(),
      ),
      GoRoute(
        path: '/strava',
        builder: (context, state) => const StravaScreen(),
      ),
      GoRoute(
        path: '/partner/dashboard',
        builder: (context, state) => const PartnerDashboardScreen(),
      ),
      GoRoute(
        path: '/partner/analytics',
        builder: (context, state) => const PartnerAnalyticsScreen(),
      ),
      GoRoute(
        path: '/partner/check-in',
        builder: (context, state) => const PartnerCheckInScreen(),
      ),
      GoRoute(
        path: '/partner/check-ins',
        builder: (context, state) => const PartnerCheckInsScreen(),
      ),
      GoRoute(
        path: '/partner/facilities',
        builder: (context, state) => const PartnerFacilitiesScreen(),
      ),
      GoRoute(
        path: '/partner/payouts',
        builder: (context, state) => const PartnerPayoutsScreen(),
      ),
      GoRoute(
        path: '/partner/slots',
        builder: (context, state) => const PartnerSlotsScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) =>
            TabShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/home',
                builder: (context, state) => const HomeScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/explore',
                builder: (context, state) => const ExploreScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/pass',
                builder: (context, state) => const PassScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/reservations',
                builder: (context, state) =>
                    const MyBookingsScreen(showBack: false),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profile',
                builder: (context, state) => const ProfileScreen(),
              ),
            ],
          ),
        ],
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) =>
            CompanyTabShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/company/dashboard',
                builder: (context, state) => const CompanyDashboardScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/company/employees',
                builder: (context, state) => const CompanyEmployeesScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/company/invite',
                builder: (context, state) => const CompanyInvitationScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/company/profile',
                builder: (context, state) => const ProfileScreen(),
              ),
            ],
          ),
        ],
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) =>
            GymTabShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/gym/dashboard',
                builder: (context, state) =>
                    const PartnerDashboardScreen(showBack: false),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/gym/slots',
                builder: (context, state) =>
                    const PartnerSlotsScreen(showBack: false),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/gym/check-in',
                builder: (context, state) =>
                    const PartnerCheckInsScreen(showBack: false),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/gym/payouts',
                builder: (context, state) =>
                    const PartnerPayoutsScreen(showBack: false),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/gym/profile',
                builder: (context, state) => const ProfileScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
}

class _RootRoute extends ConsumerWidget {
  const _RootRoute();

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authControllerProvider);
    if (auth.isLoading) return const SplashScreen();
    return const WelcomeScreen();
  }
}
