import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import type { Queue } from 'bullmq';
import { getBadgeQueue, closeQueue, type EvaluateBadgesJob } from '../lib/queue.js';

declare module 'fastify' {
  interface FastifyInstance {
    badgeQueue: Queue<EvaluateBadgesJob> | null;
  }
}

export const queuePlugin = fp(async (app: FastifyInstance) => {
  app.decorate('badgeQueue', getBadgeQueue());

  app.addHook('onClose', async () => {
    await closeQueue();
  });
});
