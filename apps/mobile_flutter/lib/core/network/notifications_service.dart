import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:timezone/data/latest.dart' as tz_data;
import 'package:timezone/timezone.dart' as tz;

/// Dart port of `apps/mobile/src/lib/notifications.ts`.
///
/// Remote push (Expo Push Token in the RN app) is intentionally NOT wired
/// here — see the migration plan's "Risques" section: moving to native
/// FCM/APNs requires a configured Firebase project (google-services.json /
/// APNs keys) and a backend contract change to `/users/me/push-token`,
/// neither available in this environment. Local notifications (booking
/// reminders, badge unlocks, geofence alerts) work standalone and are fully
/// wired below.
class NotificationsService {
  final _plugin = FlutterLocalNotificationsPlugin();

  static const _geofenceCategoryId = 'geofence-pass';
  static const _showPassActionId = 'show-pass';

  Future<void> init({required void Function(String? payload) onNotificationTap}) async {
    tz_data.initializeTimeZones();
    const androidInit = AndroidInitializationSettings('@mipmap/ic_launcher');
    final iosInit = DarwinInitializationSettings(
      requestAlertPermission: false,
      requestBadgePermission: false,
      requestSoundPermission: false,
      notificationCategories: [
        DarwinNotificationCategory(
          _geofenceCategoryId,
          actions: [
            DarwinNotificationAction.plain(_showPassActionId, 'Afficher mon Pass'),
          ],
        ),
      ],
    );

    await _plugin.initialize(
      InitializationSettings(android: androidInit, iOS: iosInit),
      onDidReceiveNotificationResponse: (response) => onNotificationTap(response.payload),
    );
  }

  Future<bool> requestPermissions() async {
    final android = await _plugin
        .resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>()
        ?.requestNotificationsPermission();
    final ios = await _plugin
        .resolvePlatformSpecificImplementation<IOSFlutterLocalNotificationsPlugin>()
        ?.requestPermissions(alert: true, badge: true, sound: true);
    return (android ?? true) && (ios ?? true);
  }

  /// Mirrors `scheduleBookingReminder`: fires 60 minutes before `startAt`.
  Future<void> scheduleBookingReminder({
    required int id,
    required String facilityName,
    required DateTime startAt,
  }) async {
    final triggerAt = startAt.subtract(const Duration(minutes: 60));
    if (triggerAt.isBefore(DateTime.now())) return;

    await _plugin.zonedSchedule(
      id,
      'Séance à venir',
      'Ta réservation chez $facilityName commence dans 1 heure.',
      tz.TZDateTime.from(triggerAt, tz.local),
      const NotificationDetails(
        android: AndroidNotificationDetails('booking_reminders', 'Rappels de réservation'),
        iOS: DarwinNotificationDetails(),
      ),
      androidScheduleMode: AndroidScheduleMode.exactAllowWhileIdle,
      uiLocalNotificationDateInterpretation: UILocalNotificationDateInterpretation.absoluteTime,
    );
  }

  Future<void> cancelBookingReminder(int id) => _plugin.cancel(id);

  Future<void> showBadgeNotification(String badgeName) async {
    await _plugin.show(
      badgeName.hashCode,
      'Badge débloqué !',
      'Tu as débloqué le badge « $badgeName ».',
      const NotificationDetails(
        android: AndroidNotificationDetails('badges', 'Badges débloqués'),
        iOS: DarwinNotificationDetails(),
      ),
    );
  }

  /// Mirrors the geofence-arrival notification with the "Afficher mon Pass"
  /// action (category `geofence-pass`), matching `lib/geofencing.ts`.
  Future<void> showGeofenceAlert({required String facilityName, required String bookingId}) async {
    await _plugin.show(
      bookingId.hashCode,
      'Vous êtes arrivé',
      'Vous êtes proche de $facilityName — présentez votre pass à l\'entrée.',
      NotificationDetails(
        android: const AndroidNotificationDetails(
          'geofence',
          'Alertes de proximité',
          actions: [AndroidNotificationAction(_showPassActionId, 'Afficher mon Pass')],
        ),
        iOS: const DarwinNotificationDetails(categoryIdentifier: _geofenceCategoryId),
      ),
      payload: '/access-pass/$bookingId',
    );
  }
}
