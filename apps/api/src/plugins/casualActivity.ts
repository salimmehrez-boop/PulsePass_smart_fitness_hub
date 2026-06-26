import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import {
  createCasualActivityService,
  type CasualActivityService,
} from '../services/casualActivity.js';

declare module 'fastify' {
  interface FastifyInstance {
    casualActivityService: CasualActivityService;
  }
}

export const casualActivityPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('casualActivityService', createCasualActivityService(app.prisma));
});
