import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { handleOAuth } from '../services/oauth.js';

const oauthSchema = z.object({
  idToken: z.string().min(1),
  provider: z.enum(['GOOGLE', 'APPLE']),
});

export async function oauthRoutes(app: FastifyInstance) {
  app.post('/', async (request, reply) => {
    const result = oauthSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const tokens = await handleOAuth(app, app.prisma, result.data, {
        userAgent: request.headers['user-agent'],
        ipAddress: request.ip,
      });
      return reply.status(200).send(tokens);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'OAuth authentication failed';
      return reply.status(401).send({ error: message });
    }
  });
}
