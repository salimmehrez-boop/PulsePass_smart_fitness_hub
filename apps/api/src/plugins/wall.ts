import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createWallService, type WallService } from '../services/wall.js';

declare module 'fastify' {
  interface FastifyInstance {
    wallService: WallService;
  }
}

async function wallPluginFn(app: FastifyInstance) {
  const redis = (app as unknown as { redis?: import('ioredis').Redis }).redis;
  app.decorate('wallService', createWallService(app.prisma, app.io, redis));
}

export const wallPlugin = fp(wallPluginFn, {
  name: 'wallPlugin',
  dependencies: ['prismaPlugin', 'chatPlugin'],
});
