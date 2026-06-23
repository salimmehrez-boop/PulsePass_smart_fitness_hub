import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createPartnerService, type PartnerService } from '../services/partner.js';

declare module 'fastify' {
  interface FastifyInstance {
    partnerService: PartnerService;
  }
}

export const partnerPlugin = fp(async (app: FastifyInstance) => {
  app.decorate(
    'partnerService',
    createPartnerService(app.prisma, (tokens, title, body, data) =>
      app.notificationService.sendPush(tokens, title, body, data)
    )
  );
});
