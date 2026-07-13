import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createOrganizationService, type OrganizationService } from '../services/organization.js';

declare module 'fastify' {
  interface FastifyInstance {
    organizationService: OrganizationService;
  }
}

export const organizationPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('organizationService', createOrganizationService(app.prisma));
});
