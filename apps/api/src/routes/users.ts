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
