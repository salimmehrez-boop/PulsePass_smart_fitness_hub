import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { ModerationError, ReportReason } from '../services/moderation.js';

const reportSchema = z.object({
  reason: z.nativeEnum(ReportReason),
  details: z.string().max(1000).optional(),
});

export async function moderationRoutes(app: FastifyInstance) {
  // Block a user
  app.post('/:id/block', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id: blockedId } = request.params as { id: string };

    try {
      await app.moderationService.blockUser(authUser.sub, blockedId);
      return reply.status(201).send({ success: true });
    } catch (error) {
      if (error instanceof ModerationError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  // Unblock a user
  app.delete('/:id/block', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id: blockedId } = request.params as { id: string };

    await app.moderationService.unblockUser(authUser.sub, blockedId);
    return reply.status(204).send();
  });

  // Report a user
  app.post('/:id/report', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id: reportedId } = request.params as { id: string };
    const result = reportSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      await app.moderationService.reportUser(
        authUser.sub,
        reportedId,
        result.data.reason,
        result.data.details
      );
      return reply.status(201).send({ success: true });
    } catch (error) {
      if (error instanceof ModerationError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  // List blocked user IDs (used by client to hide content)
  app.get('/blocked', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const ids = await app.moderationService.getBlockedIds(authUser.sub);
    return reply.send({ blockedIds: ids });
  });
}
