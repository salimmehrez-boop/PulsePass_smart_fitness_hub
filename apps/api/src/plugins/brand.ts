import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createBrandService, type BrandService } from '../services/brand.js';

declare module 'fastify' {
  interface FastifyInstance {
    brandService: BrandService;
  }
}

export const brandPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('brandService', createBrandService(app.prisma));
});
