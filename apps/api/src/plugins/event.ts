import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createEventService, type EventService } from '../services/event.js';

declare module 'fastify' {
  interface FastifyInstance {
    eventService: EventService;
  }
}

export const eventPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('eventService', createEventService(app.prisma));
});
