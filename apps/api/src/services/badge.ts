import type { PrismaClient } from '@prisma/client';

export type BadgeCriteriaType = 'CHECKIN_COUNT' | 'ACTIVITY_VARIETY' | 'WEEK_STREAK';

export interface BadgeCriteria {
  type: BadgeCriteriaType;
  value: number;
}

export interface BadgeInfo {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  creditReward: number;
  criteria: BadgeCriteria;
}

export interface UserBadgeInfo extends BadgeInfo {
  earnedAt: string;
}

export interface BadgeWithStatus extends BadgeInfo {
  earned: boolean;
  earnedAt: string | null;
}

export interface BadgeService {
  getAllBadgesForUser(userId: string): Promise<BadgeWithStatus[]>;
  getUserBadges(userId: string): Promise<UserBadgeInfo[]>;
  evaluateBadges(userId: string): Promise<UserBadgeInfo[]>;
}

function getIsoWeekKey(date: Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const week1 = new Date(d.getFullYear(), 0, 4);
  const weekNum =
    1 +
    Math.round(((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7);
  return `${d.getFullYear()}-${weekNum}`;
}

export function createBadgeService(prisma: PrismaClient): BadgeService {
  async function evaluateCriteria(userId: string, criteria: BadgeCriteria): Promise<boolean> {
    if (criteria.type === 'CHECKIN_COUNT') {
      const count = await prisma.booking.count({
        where: { userId, status: 'CHECKED_IN' },
      });
      return count >= criteria.value;
    }

    if (criteria.type === 'ACTIVITY_VARIETY') {
      const bookings = await prisma.booking.findMany({
        where: { userId, status: 'CHECKED_IN' },
        select: { slot: { select: { activityType: true } } },
      });
      const distinct = new Set(bookings.map(b => b.slot.activityType));
      return distinct.size >= criteria.value;
    }

    if (criteria.type === 'WEEK_STREAK') {
      const bookings = await prisma.booking.findMany({
        where: { userId, status: 'CHECKED_IN', checkedInAt: { not: null } },
        select: { checkedInAt: true },
      });

      const weeksWithActivity = new Set(bookings.map(b => getIsoWeekKey(b.checkedInAt!)));

      const now = new Date();
      for (let i = 0; i < criteria.value; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - i * 7);
        if (!weeksWithActivity.has(getIsoWeekKey(d))) return false;
      }
      return true;
    }

    return false;
  }

  return {
    async getAllBadgesForUser(userId) {
      const [allBadges, earnedBadges] = await Promise.all([
        prisma.badge.findMany({ orderBy: { createdAt: 'asc' } }),
        prisma.userBadge.findMany({ where: { userId } }),
      ]);

      const earnedMap = new Map(earnedBadges.map(ub => [ub.badgeId, ub]));

      return allBadges.map(badge => {
        const earned = earnedMap.get(badge.id);
        return {
          id: badge.id,
          name: badge.name,
          description: badge.description,
          iconUrl: badge.iconUrl,
          creditReward: badge.creditReward,
          criteria: badge.criteria as unknown as BadgeCriteria,
          earned: !!earned,
          earnedAt: earned?.earnedAt.toISOString() ?? null,
        };
      });
    },

    async getUserBadges(userId) {
      const userBadges = await prisma.userBadge.findMany({
        where: { userId },
        include: { badge: true },
        orderBy: { earnedAt: 'desc' },
      });

      return userBadges.map(ub => ({
        id: ub.badge.id,
        name: ub.badge.name,
        description: ub.badge.description,
        iconUrl: ub.badge.iconUrl,
        creditReward: ub.badge.creditReward,
        criteria: ub.badge.criteria as unknown as BadgeCriteria,
        earnedAt: ub.earnedAt.toISOString(),
      }));
    },

    async evaluateBadges(userId) {
      const allBadges = await prisma.badge.findMany();
      const earnedIds = new Set(
        (await prisma.userBadge.findMany({ where: { userId }, select: { badgeId: true } })).map(
          ub => ub.badgeId
        )
      );

      const newlyEarned: UserBadgeInfo[] = [];

      const unearnedBadges = allBadges.filter(b => !earnedIds.has(b.id));
      const evalResults = await Promise.all(
        unearnedBadges.map(async badge => ({
          badge,
          met: await evaluateCriteria(userId, badge.criteria as unknown as BadgeCriteria),
        }))
      );

      for (const { badge, met } of evalResults) {
        if (!met) continue;

        const criteria = badge.criteria as unknown as BadgeCriteria;

        const userBadge = await prisma.$transaction(async tx => {
          const created = await tx.userBadge.create({
            data: { userId, badgeId: badge.id, creditsAwarded: badge.creditReward },
          });

          if (badge.creditReward > 0) {
            const wallet = await tx.wallet.findUnique({ where: { userId } });
            if (wallet) {
              await tx.wallet.update({
                where: { id: wallet.id },
                data: { balance: { increment: badge.creditReward } },
              });
              await tx.transaction.create({
                data: {
                  walletId: wallet.id,
                  type: 'BONUS',
                  amount: badge.creditReward,
                  currency: 'EUR',
                },
              });
            }
          }

          return created;
        });

        newlyEarned.push({
          id: badge.id,
          name: badge.name,
          description: badge.description,
          iconUrl: badge.iconUrl,
          creditReward: badge.creditReward,
          criteria: criteria,
          earnedAt: userBadge.earnedAt.toISOString(),
        });
      }

      return newlyEarned;
    },
  };
}
