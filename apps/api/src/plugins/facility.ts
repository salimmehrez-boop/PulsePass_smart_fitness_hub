import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createFacilityService, type FacilityService } from '../services/facility.js';

declare module 'fastify' {
  interface FastifyInstance {
    facilityService: FacilityService;
  }
}

export const facilityPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('facilityService', createFacilityService(app.prisma));
});
