import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createStravaService, type StravaService } from '../services/strava.js';

declare module 'fastify' {
  interface FastifyInstance {
    stravaService: StravaService;
  }
}

async function stravaPluginFn(app: FastifyInstance) {
  app.decorate('stravaService', createStravaService(app.prisma));
}

export const stravaPlugin = fp(stravaPluginFn, {
  name: 'stravaPlugin',
  dependencies: ['prismaPlugin'],
});
