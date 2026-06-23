import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createWearableService, type WearableService } from '../services/wearable.js';

declare module 'fastify' {
  interface FastifyInstance {
    wearableService: WearableService;
  }
}

export const wearablePlugin = fp(async (app: FastifyInstance) => {
  app.decorate('wearableService', createWearableService(app.prisma));
});
