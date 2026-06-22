import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import type { Booking } from './auth';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

const REMINDER_MINUTES_BEFORE = 60;

export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  let finalStatus = existingStatus;

  if (existingStatus !== 'granted') {
    const { status } = await Notifications.requestPermissionsAsync();
    finalStatus = status;
  }

  return finalStatus === 'granted';
}

export async function scheduleBookingReminder(booking: Booking): Promise<string | null> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) {
    return null;
  }

  const startAt = new Date(booking.slot.startAt);
  const triggerDate = new Date(startAt.getTime() - REMINDER_MINUTES_BEFORE * 60 * 1000);

  if (triggerDate.getTime() <= Date.now()) {
    return null;
  }

  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Rappel PulsePass',
      body: `Votre séance ${booking.slot.activityType.toLowerCase()} à ${booking.slot.facility.name} commence dans ${REMINDER_MINUTES_BEFORE} minutes.`,
      data: { bookingId: booking.id },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: triggerDate,
    },
  });

  return identifier;
}

export async function cancelBookingReminder(identifier: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(identifier);
}

export async function getExpoPushToken(): Promise<string | null> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return null;

  // Push tokens only work on physical devices, not simulators
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;

  try {
    const extra = Constants.expoConfig?.extra as Record<string, unknown> | undefined;
    const projectId =
      (extra?.eas as Record<string, string> | undefined)?.projectId ??
      Constants.easConfig?.projectId;
    const token = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    return token.data;
  } catch {
    return null;
  }
}

export async function showBadgeNotification(
  badgeName: string,
  creditReward: number
): Promise<void> {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return;

  await Notifications.scheduleNotificationAsync({
    content: {
      title: '🏅 Badge débloqué !',
      body:
        creditReward > 0
          ? `"${badgeName}" — +${creditReward} crédits bonus gagnés.`
          : `Tu as obtenu le badge "${badgeName}".`,
      sound: true,
    },
    trigger: null,
  });
}
