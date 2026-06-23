import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createCarpoolService, type CarpoolService } from '../services/carpool.js';

declare module 'fastify' {
  interface FastifyInstance {
    carpoolService: CarpoolService;
  }
}

async function carpoolPluginFn(app: FastifyInstance) {
  app.decorate('carpoolService', createCarpoolService(app.prisma, app.messageService));
}

export const carpoolPlugin = fp(carpoolPluginFn, {
  name: 'carpoolPlugin',
  dependencies: ['prismaPlugin', 'messagePlugin'],
});
