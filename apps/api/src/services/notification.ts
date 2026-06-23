import type { PrismaClient } from '@prisma/client';

const EXPO_PUSH_URL = 'https://exp.host/--/expo-push-notification-service/api/push/send';

export interface NotificationService {
  sendBadgeNotifications(
    userId: string,
    badges: Array<{ name: string; creditReward: number }>
  ): Promise<void>;
  sendPush(
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, unknown>
  ): Promise<void>;
}

export function createNotificationService(prisma: PrismaClient): NotificationService {
  return {
    async sendBadgeNotifications(userId, badges) {
      if (badges.length === 0) return;

      const device = await prisma.device.findFirst({
        where: { userId, pushToken: { not: null } },
        orderBy: { lastActiveAt: 'desc' },
      });

      if (!device?.pushToken) return;

      const messages = badges.map(badge => ({
        to: device.pushToken,
        title: '🏅 Badge débloqué !',
        body:
          badge.creditReward > 0
            ? `Tu as obtenu "${badge.name}" et gagné ${badge.creditReward} crédits bonus.`
            : `Tu as obtenu le badge "${badge.name}".`,
        data: { type: 'BADGE_EARNED', badgeName: badge.name },
        sound: 'default' as const,
      }));

      try {
        await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(messages),
        });
      } catch {
        // Non-blocking: failure here must not break the check-in flow
      }
    },

    async sendPush(tokens, title, body, data = {}) {
      if (tokens.length === 0) return;

      const messages = tokens.map(token => ({
        to: token,
        title,
        body,
        data,
        sound: 'default' as const,
      }));

      try {
        await fetch(EXPO_PUSH_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify(messages),
        });
      } catch {
        // Non-blocking
      }
    },
  };
}
