import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createPassService, type PassService } from '../services/pass.js';

declare module 'fastify' {
  interface FastifyInstance {
    passService: PassService;
  }
}

export const passPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('passService', createPassService(app.prisma));
});
