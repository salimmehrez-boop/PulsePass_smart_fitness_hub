import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { BuddyError } from '../services/buddy.js';

const openSchema = z.object({
  bookingId: z.string().uuid(),
});

export async function buddyRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const sessions = await app.buddyService.listOpenSessions(authUser.sub);
    return reply.send(sessions);
  });

  app.post('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = openSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      await app.buddyService.openSession(authUser.sub, result.data.bookingId);
      return reply.status(201).send({ success: true });
    } catch (error) {
      if (error instanceof BuddyError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.delete('/:bookingId', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { bookingId } = request.params as { bookingId: string };

    try {
      await app.buddyService.closeSession(authUser.sub, bookingId);
      return reply.status(204).send();
    } catch (error) {
      if (error instanceof BuddyError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.get('/:bookingId/status', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { bookingId } = request.params as { bookingId: string };
    const status = await app.buddyService.getSessionStatus(bookingId);
    return reply.send(status);
  });
}
