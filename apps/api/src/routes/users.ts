import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';

const updateProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  phone: z.string().optional(),
  preferredLanguage: z.enum(['fr', 'en', 'ar']).optional(),
});

const pushTokenSchema = z.object({
  token: z.string().min(1),
  platform: z.string().min(1),
});

export async function userRoutes(app: FastifyInstance) {
  app.get('/me', { preHandler: [app.authenticate] }, async request => {
    const authUser = getAuthUser(request);
    const user = await app.prisma.user.findUniqueOrThrow({
      where: { id: authUser.sub },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        preferredLanguage: true,
        role: true,
        createdAt: true,
        fitnessProfile: true,
      },
    });

    return user;
  });

  app.patch('/me', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = updateProfileSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const user = await app.prisma.user.update({
      where: { id: authUser.sub },
      data: result.data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        avatarUrl: true,
        preferredLanguage: true,
        role: true,
      },
    });

    return user;
  });

  app.get('/search', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { q, limit } = request.query as { q?: string; limit?: string };
    if (!q || q.trim().length < 2) {
      return reply.status(400).send({ error: 'Query must be at least 2 characters' });
    }

    const take = Math.min(Number(limit) || 20, 50);
    const users = await app.prisma.user.findMany({
      where: {
        id: { not: authUser.sub },
        OR: [
          { firstName: { contains: q.trim(), mode: 'insensitive' } },
          { lastName: { contains: q.trim(), mode: 'insensitive' } },
        ],
      },
      select: { id: true, firstName: true, lastName: true, avatarUrl: true },
      take,
    });

    // Enrich with connection status
    const connections = await app.prisma.buddyConnection.findMany({
      where: {
        OR: [
          { requesterId: authUser.sub, addresseeId: { in: users.map(u => u.id) } },
          { requesterId: { in: users.map(u => u.id) }, addresseeId: authUser.sub },
        ],
      },
    });

    const enriched = users.map(u => {
      const conn = connections.find(c => c.requesterId === u.id || c.addresseeId === u.id);
      let connectionStatus: 'NONE' | 'PENDING_SENT' | 'PENDING_RECEIVED' | 'ACCEPTED' | 'BLOCKED' = 'NONE';
      if (conn) {
        if (conn.status === 'ACCEPTED') connectionStatus = 'ACCEPTED';
        else if (conn.status === 'BLOCKED') connectionStatus = 'BLOCKED';
        else if (conn.requesterId === authUser.sub) connectionStatus = 'PENDING_SENT';
        else connectionStatus = 'PENDING_RECEIVED';
      }
      return { ...u, connectionStatus, connectionId: conn?.id ?? null };
    });

    return { users: enriched };
  });

  app.get('/me/tickets', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const registrations = await app.prisma.eventRegistration.findMany({
      where: { userId: authUser.sub, status: 'CONFIRMED' },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            startAt: true,
            endAt: true,
            address: true,
            coverPhotoUrl: true,
            category: true,
            level: true,
            activityType: true,
          },
        },
      },
      orderBy: { event: { startAt: 'asc' } },
    });

    const now = new Date();
    const tickets = registrations.map(r => ({
      id: r.id,
      status: r.checkedInAt ? 'CHECKED_IN' : ('CONFIRMED' as string),
      bibNumber: r.bibNumber,
      waveGroup: r.waveGroup,
      checkedInAt: r.checkedInAt,
      createdAt: r.createdAt,
      event: r.event,
      isPast: r.event.endAt < now,
    }));

    return reply.send({ tickets });
  });

  app.post('/me/push-token', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = pushTokenSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const { token, platform } = result.data;
    const existing = await app.prisma.device.findFirst({
      where: { userId: authUser.sub, platform },
    });

    if (existing) {
      await app.prisma.device.update({
        where: { id: existing.id },
        data: { pushToken: token, lastActiveAt: new Date() },
      });
    } else {
      await app.prisma.device.create({
        data: { userId: authUser.sub, platform, pushToken: token },
      });
    }

    return reply.status(204).send();
  });
}
