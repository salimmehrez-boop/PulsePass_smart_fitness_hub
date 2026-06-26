import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import {
  createBuddyConnectionService,
  type BuddyConnectionService,
} from '../services/buddyConnection.js';

declare module 'fastify' {
  interface FastifyInstance {
    buddyConnectionService: BuddyConnectionService;
  }
}

export const buddyConnectionPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('buddyConnectionService', createBuddyConnectionService(app.prisma));
});
