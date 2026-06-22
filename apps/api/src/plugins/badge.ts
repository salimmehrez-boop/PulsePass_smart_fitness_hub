import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createBadgeService, type BadgeService } from '../services/badge.js';

declare module 'fastify' {
  interface FastifyInstance {
    badgeService: BadgeService;
  }
}

export const badgePlugin = fp(async (app: FastifyInstance) => {
  app.decorate('badgeService', createBadgeService(app.prisma));
});
