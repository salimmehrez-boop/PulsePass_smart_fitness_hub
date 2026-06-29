import * as Location from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { getBookings, type Booking } from './auth';

const GEOFENCING_TASK = 'pulsepass-geofencing';
const NOTIFIED_BOOKINGS_KEY = 'notified-geofence-bookings';

interface GeoLocation {
  latitude: number;
  longitude: number;
}

async function loadNotifiedBookings(): Promise<Set<string>> {
  try {
    const raw = await SecureStore.getItemAsync(NOTIFIED_BOOKINGS_KEY);
    return raw ? new Set(JSON.parse(raw) as string[]) : new Set();
  } catch {
    return new Set();
  }
}

async function saveNotifiedBookings(set: Set<string>): Promise<void> {
  try {
    await SecureStore.setItemAsync(NOTIFIED_BOOKINGS_KEY, JSON.stringify([...set]));
  } catch {
    // Ignore secure store write errors in background task
  }
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistanceKm(a: GeoLocation, b: GeoLocation): number {
  const R = 6371;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(a.longitude - b.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const sinDlat = Math.sin(dLat / 2);
  const sinDlon = Math.sin(dLon / 2);

  const h = sinDlat * sinDlat + Math.cos(lat1) * Math.cos(lat2) * sinDlon * sinDlon;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

function isWithinWindow(startAt: string): boolean {
  const start = new Date(startAt).getTime();
  const now = Date.now();
  return start > now && start - now <= 2 * 60 * 60 * 1000;
}

async function sendGeofenceNotification(booking: Booking): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Tu es arrivé 🎯',
      body: `Ta séance ${booking.slot.activityType.toLowerCase()} à ${booking.slot.facility.name} commence bientôt. Affiche ton pass d'accès.`,
      data: { bookingId: booking.id, screen: 'access-pass' },
      categoryIdentifier: 'geofence-pass',
    },
    trigger: null,
  });
}

async function checkGeofences(location: Location.LocationObject): Promise<void> {
  try {
    const bookings = await getBookings();
    const notifiedBookings = await loadNotifiedBookings();

    const eligible = bookings.filter(
      b => b.status !== 'CANCELLED' && b.status !== 'CHECKED_IN' && isWithinWindow(b.slot.startAt)
    );

    for (const booking of eligible) {
      const radius = booking.slot.facility.geofencingRadius ?? 100;
      const facilityLat = booking.slot.facility.latitude;
      const facilityLng = booking.slot.facility.longitude;

      if (facilityLat === undefined || facilityLng === undefined) {
        continue;
      }

      const distanceMeters =
        haversineDistanceKm(
          { latitude: location.coords.latitude, longitude: location.coords.longitude },
          { latitude: facilityLat, longitude: facilityLng }
        ) * 1000;

      if (distanceMeters <= radius && !notifiedBookings.has(booking.id)) {
        notifiedBookings.add(booking.id);
        await saveNotifiedBookings(notifiedBookings);
        await sendGeofenceNotification(booking);
      }
    }
  } catch {
    // silently fail to avoid crashing the background task
  }
}

TaskManager.defineTask(GEOFENCING_TASK, async ({ data, error }) => {
  if (error) {
    return;
  }

  const locationData = data as { locations?: Location.LocationObject[] } | undefined;
  const locations = locationData?.locations ?? [];

  for (const location of locations) {
    await checkGeofences(location);
  }
});

export async function setupGeofenceNotificationCategory(): Promise<void> {
  await Notifications.setNotificationCategoryAsync('geofence-pass', [
    {
      identifier: 'show-pass',
      buttonTitle: 'Afficher mon Pass',
      options: { opensAppToForeground: true },
    },
  ]);
}

export async function requestGeofencingPermissions(): Promise<boolean> {
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (foreground.status !== 'granted') {
    return false;
  }

  if (Platform.OS === 'android') {
    const background = await Location.requestBackgroundPermissionsAsync();
    if (background.status !== 'granted') {
      return false;
    }
  }

  return true;
}

export async function startGeofencing(): Promise<void> {
  const hasPermission = await requestGeofencingPermissions();
  if (!hasPermission) {
    return;
  }

  const isRunning = await Location.hasStartedLocationUpdatesAsync(GEOFENCING_TASK);
  if (isRunning) {
    return;
  }

  await Location.startLocationUpdatesAsync(GEOFENCING_TASK, {
    accuracy: Location.Accuracy.Balanced,
    distanceInterval: 50,
    deferredUpdatesDistance: 100,
    foregroundService: {
      notificationTitle: 'PulsePass',
      notificationBody: 'Détection de proximité active pour vos réservations.',
      notificationColor: '#c3f400',
    },
    pausesUpdatesAutomatically: false,
  });
}

export async function stopGeofencing(): Promise<void> {
  const isRunning = await Location.hasStartedLocationUpdatesAsync(GEOFENCING_TASK);
  if (isRunning) {
    await Location.stopLocationUpdatesAsync(GEOFENCING_TASK);
  }
}

