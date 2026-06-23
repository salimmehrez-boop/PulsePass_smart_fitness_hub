import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createModerationService, type ModerationService } from '../services/moderation.js';

declare module 'fastify' {
  interface FastifyInstance {
    moderationService: ModerationService;
  }
}

export const moderationPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('moderationService', createModerationService(app.prisma));
});
