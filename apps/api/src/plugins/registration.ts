import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createRegistrationService, type RegistrationService } from '../services/registration.js';

declare module 'fastify' {
  interface FastifyInstance {
    registrationService: RegistrationService;
  }
}

export const registrationPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('registrationService', createRegistrationService(app.prisma, app.cmiService, app.io));
}, { dependencies: ['prismaPlugin', 'cmiPlugin'] });
