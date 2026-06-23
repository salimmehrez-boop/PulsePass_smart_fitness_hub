import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createTrainingPackService, type TrainingPackService } from '../services/trainingPack.js';

declare module 'fastify' {
  interface FastifyInstance {
    trainingPackService: TrainingPackService;
  }
}

async function trainingPackPluginFn(app: FastifyInstance) {
  app.decorate('trainingPackService', createTrainingPackService(app.prisma));
}

export const trainingPackPlugin = fp(trainingPackPluginFn, {
  name: 'trainingPackPlugin',
  dependencies: ['prismaPlugin'],
});
