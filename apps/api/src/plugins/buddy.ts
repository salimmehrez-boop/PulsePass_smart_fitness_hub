import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createBuddyService, type BuddyService } from '../services/buddy.js';

declare module 'fastify' {
  interface FastifyInstance {
    buddyService: BuddyService;
  }
}

export const buddyPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('buddyService', createBuddyService(app.prisma));
});
