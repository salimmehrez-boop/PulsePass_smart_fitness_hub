import type { FastifyInstance, FastifyReply } from 'fastify';
import { getAuthUser } from '../lib/auth.js';
import { TrainingPackError } from '../services/trainingPack.js';

function handleError(error: unknown, reply: FastifyReply): never {
  if (error instanceof TrainingPackError) {
    const statusCode =
      error.code === 'NOT_FOUND'
        ? 404
        : error.code === 'FORBIDDEN'
          ? 403
          : error.code === 'CONFLICT'
            ? 409
            : 400;
    reply.status(statusCode).send({ error: error.message });
  } else {
    throw error;
  }
  throw error;
}

export async function trainingPackRoutes(app: FastifyInstance) {
  const authGuard = [app.authenticate];

  // POST /events/:id/training-pack/subscribe
  app.post('/:id/training-pack/subscribe', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    try {
      const subscription = await app.trainingPackService.subscribeToTrainingPack(authUser.sub, id);
      return reply.status(201).send(subscription);
    } catch (error) {
      return handleError(error, reply);
    }
  });

  // GET /events/:id/training-pack
  app.get('/:id/training-pack', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    try {
      const pack = await app.trainingPackService.getTrainingPack(authUser.sub, id);
      return reply.send(pack);
    } catch (error) {
      return handleError(error, reply);
    }
  });

  // POST /events/:id/training-pack/sessions/:sessionId/complete
  app.post(
    '/:id/training-pack/sessions/:sessionId/complete',
    { preHandler: authGuard },
    async (request, reply) => {
      const authUser = getAuthUser(request);
      const { sessionId } = request.params as { id: string; sessionId: string };
      try {
        const session = await app.trainingPackService.markSessionComplete(authUser.sub, sessionId);
        return reply.send(session);
      } catch (error) {
        return handleError(error, reply);
      }
    }
  );
}
