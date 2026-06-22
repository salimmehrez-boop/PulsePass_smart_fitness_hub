import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import {
  createFitnessProfileService,
  type FitnessProfileService,
} from '../services/fitnessProfile.js';

declare module 'fastify' {
  interface FastifyInstance {
    fitnessProfileService: FitnessProfileService;
  }
}

export const fitnessProfilePlugin = fp(async (app: FastifyInstance) => {
  app.decorate('fitnessProfileService', createFitnessProfileService(app.prisma));
});
