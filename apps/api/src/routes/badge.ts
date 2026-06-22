import type { FastifyInstance } from 'fastify';
import { getAuthUser } from '../lib/auth.js';

export async function badgeRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const badges = await app.badgeService.getAllBadgesForUser(authUser.sub);
    return reply.send(badges);
  });

  app.get('/me', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const badges = await app.badgeService.getUserBadges(authUser.sub);
    return reply.send(badges);
  });
}
