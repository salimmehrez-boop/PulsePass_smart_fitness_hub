import type { PrismaClient, BuddySessionStatus } from '@prisma/client';

export interface BuddySessionItem {
  id: string;
  bookingId: string;
  status: BuddySessionStatus;
  createdAt: string;
  user: { id: string; firstName: string | null; lastName: string | null };
  slot: {
    id: string;
    activityType: string;
    startAt: string;
    endAt: string;
    facility: { id: string; name: string; address: string };
  };
}

export interface BuddyService {
  listOpenSessions(excludeUserId: string): Promise<BuddySessionItem[]>;
  openSession(userId: string, bookingId: string): Promise<void>;
  closeSession(userId: string, bookingId: string): Promise<void>;
  getSessionStatus(bookingId: string): Promise<{ isOpen: boolean }>;
}

export class BuddyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BuddyError';
  }
}

export function createBuddyService(prisma: PrismaClient): BuddyService {
  return {
    async listOpenSessions(excludeUserId) {
      const sessions = await prisma.buddySession.findMany({
        where: { status: 'OPEN' },
        orderBy: { createdAt: 'desc' },
      });

      if (sessions.length === 0) return [];

      // Hide users blocked by the requester or who have blocked the requester
      const [blockedByMe, blockedMe] = await Promise.all([
        prisma.userBlock.findMany({
          where: { blockerId: excludeUserId },
          select: { blockedId: true },
        }),
        prisma.userBlock.findMany({
          where: { blockedId: excludeUserId },
          select: { blockerId: true },
        }),
      ]);
      const hiddenUserIds = [
        ...blockedByMe.map(b => b.blockedId),
        ...blockedMe.map(b => b.blockerId),
      ];

      const bookings = await prisma.booking.findMany({
        where: {
          id: { in: sessions.map(s => s.bookingId) },
          userId: { not: excludeUserId, notIn: hiddenUserIds },
          status: { in: ['CONFIRMED', 'CHECKED_IN'] },
          slot: { startAt: { gt: new Date() } },
        },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
          slot: {
            include: {
              facility: { select: { id: true, name: true, address: true } },
            },
          },
        },
      });

      const bookingMap = new Map(bookings.map(b => [b.id, b]));

      return sessions
        .map(session => {
          const booking = bookingMap.get(session.bookingId);
          if (!booking) return null;
          return {
            id: session.id,
            bookingId: session.bookingId,
            status: session.status,
            createdAt: session.createdAt.toISOString(),
            user: booking.user,
            slot: {
              id: booking.slot.id,
              activityType: booking.slot.activityType,
              startAt: booking.slot.startAt.toISOString(),
              endAt: booking.slot.endAt.toISOString(),
              facility: booking.slot.facility,
            },
          };
        })
        .filter(s => s !== null) as BuddySessionItem[];
    },

    async openSession(userId, bookingId) {
      const booking = await prisma.booking.findFirst({
        where: { id: bookingId, userId },
      });

      if (!booking) {
        throw new BuddyError('Réservation introuvable.');
      }

      if (booking.status === 'CANCELLED') {
        throw new BuddyError('La réservation est annulée.');
      }

      await prisma.buddySession.upsert({
        where: { bookingId },
        create: { bookingId, status: 'OPEN' },
        update: { status: 'OPEN' },
      });
    },

    async closeSession(userId, bookingId) {
      const booking = await prisma.booking.findFirst({
        where: { id: bookingId, userId },
      });

      if (!booking) {
        throw new BuddyError('Réservation introuvable.');
      }

      await prisma.buddySession.updateMany({
        where: { bookingId, status: 'OPEN' },
        data: { status: 'CLOSED' },
      });
    },

    async getSessionStatus(bookingId) {
      const session = await prisma.buddySession.findUnique({
        where: { bookingId },
      });
      return { isOpen: session?.status === 'OPEN' };
    },
  };
}
