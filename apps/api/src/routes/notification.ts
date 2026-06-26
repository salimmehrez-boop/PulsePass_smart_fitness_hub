import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';

const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export async function notificationRoutes(app: FastifyInstance) {
  // GET /notifications — unified activity feed for the authenticated user
  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const q = listQuerySchema.safeParse(request.query);
    if (!q.success) return reply.status(400).send({ error: q.error.flatten() });

    const limit = q.data.limit;

    const [badges, registrations, bookings] = await Promise.all([
      app.prisma.userBadge.findMany({
        where: { userId: authUser.sub },
        orderBy: { earnedAt: 'desc' },
        take: limit,
        include: { badge: { select: { name: true, iconUrl: true, creditReward: true } } },
      }),
      app.prisma.eventRegistration.findMany({
        where: { userId: authUser.sub, status: { in: ['CONFIRMED', 'WAITLISTED'] } },
        orderBy: { updatedAt: 'desc' },
        take: limit,
        include: { event: { select: { title: true, startAt: true } } },
      }),
      app.prisma.booking.findMany({
        where: { userId: authUser.sub, status: { in: ['CONFIRMED', 'CHECKED_IN'] } },
        orderBy: { createdAt: 'desc' },
        take: limit,
        include: {
          slot: {
            select: {
              activityType: true,
              startAt: true,
              facility: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    type NotificationItem = {
      id: string;
      type: string;
      title: string;
      body: string;
      data: Record<string, unknown>;
      createdAt: string;
    };

    const items: NotificationItem[] = [
      ...badges.map(ub => ({
        id: `badge:${ub.id}`,
        type: 'BADGE_EARNED' as const,
        title: 'Badge débloqué !',
        body:
          ub.creditsAwarded > 0
            ? `Tu as obtenu "${ub.badge.name}" et gagné ${ub.creditsAwarded} crédits.`
            : `Tu as obtenu le badge "${ub.badge.name}".`,
        data: { badgeId: ub.badgeId, badgeName: ub.badge.name, iconUrl: ub.badge.iconUrl },
        createdAt: ub.earnedAt.toISOString(),
      })),
      ...registrations.map(reg => ({
        id: `reg:${reg.id}`,
        type: reg.status === 'CONFIRMED' ? ('REGISTRATION_CONFIRMED' as const) : ('WAITLISTED' as const),
        title:
          reg.status === 'CONFIRMED'
            ? 'Inscription confirmée'
            : "Inscrit en liste d'attente",
        body:
          reg.status === 'CONFIRMED'
            ? `Ta place pour "${reg.event.title}" est confirmée.`
            : `Tu es en liste d’attente pour "${reg.event.title}".`,
        data: { eventId: reg.eventId, eventTitle: reg.event.title, startAt: reg.event.startAt },
        createdAt: reg.updatedAt.toISOString(),
      })),
      ...bookings.map(b => ({
        id: `booking:${b.id}`,
        type: 'BOOKING_CONFIRMED' as const,
        title: 'Réservation confirmée',
        body: `Ton créneau "${b.slot.activityType}" chez ${b.slot.facility.name} est réservé.`,
        data: {
          bookingId: b.id,
          facilityName: b.slot.facility.name,
          activityType: b.slot.activityType,
          startAt: b.slot.startAt,
        },
        createdAt: b.createdAt.toISOString(),
      })),
    ];

    items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return reply.send({ notifications: items.slice(0, limit) });
  });
}
