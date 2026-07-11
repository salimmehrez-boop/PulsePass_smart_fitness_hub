import 'dart:async';
import 'dart:math';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:geolocator/geolocator.dart';

import 'notifications_service.dart';

/// Dart port of `apps/mobile/src/lib/geofencing.ts`.
///
/// **Known gap, matching the RN app** (see migration plan "Risques" §2):
/// this watches position only while the app is in the foreground —
/// `geolocator`'s Android foreground-service background mode requires
/// manifest wiring (`FOREGROUND_SERVICE_LOCATION` permission + service
/// declaration) that needs a real device/Play Console review to validate,
/// and iOS "Always" background location needs its own Info.plist string
/// and entitlement. The RN app itself only reliably supports background
/// geofencing on Android; true cross-platform background tracking is
/// tracked as a Phase 9+ hardening item, not silently claimed here.
class GeofencingService {
  final _storage = const FlutterSecureStorage();
  static const _notifiedKey = 'notified-geofence-bookings';
  static const _defaultRadiusMeters = 100.0;

  StreamSubscription<Position>? _subscription;

  Future<bool> requestPermissions() async {
    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    return permission == LocationPermission.always || permission == LocationPermission.whileInUse;
  }

  /// [bookings] should already be filtered to eligible ones (CONFIRMED,
  /// starting within the next 2 hours, not checked in) by the caller.
  Future<void> startWatching({
    required List<Map<String, dynamic>> bookings,
    required NotificationsService notifications,
  }) async {
    await _subscription?.cancel();
    _subscription = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.medium, distanceFilter: 50),
    ).listen((position) => _checkProximity(position, bookings, notifications));
  }

  Future<void> stopWatching() async {
    await _subscription?.cancel();
    _subscription = null;
  }

  Future<void> _checkProximity(
    Position position,
    List<Map<String, dynamic>> bookings,
    NotificationsService notifications,
  ) async {
    final notified = await _getNotifiedIds();

    for (final booking in bookings) {
      final id = booking['id'] as String;
      if (notified.contains(id)) continue;

      final facility = booking['slot']['facility'] as Map<String, dynamic>;
      final lat = facility['latitude'] as num?;
      final lng = facility['longitude'] as num?;
      if (lat == null || lng == null) continue;

      final radius = (facility['geofencingRadius'] as num?)?.toDouble() ?? _defaultRadiusMeters;
      final distance = _haversineMeters(position.latitude, position.longitude, lat.toDouble(), lng.toDouble());

      if (distance <= radius) {
        await notifications.showGeofenceAlert(facilityName: facility['name'] as String, bookingId: id);
        notified.add(id);
        await _saveNotifiedIds(notified);
      }
    }
  }

  Future<Set<String>> _getNotifiedIds() async {
    final raw = await _storage.read(key: _notifiedKey);
    if (raw == null || raw.isEmpty) return {};
    return raw.split(',').toSet();
  }

  Future<void> _saveNotifiedIds(Set<String> ids) async {
    await _storage.write(key: _notifiedKey, value: ids.join(','));
  }

  double _haversineMeters(double lat1, double lon1, double lat2, double lon2) {
    const earthRadiusMeters = 6371000.0;
    final dLat = _toRadians(lat2 - lat1);
    final dLon = _toRadians(lon2 - lon1);
    final a = sin(dLat / 2) * sin(dLat / 2) +
        cos(_toRadians(lat1)) * cos(_toRadians(lat2)) * sin(dLon / 2) * sin(dLon / 2);
    final c = 2 * atan2(sqrt(a), sqrt(1 - a));
    return earthRadiusMeters * c;
  }

  double _toRadians(double degrees) => degrees * pi / 180;
}
