import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createNotificationService, type NotificationService } from '../services/notification.js';

declare module 'fastify' {
  interface FastifyInstance {
    notificationService: NotificationService;
  }
}

export const notificationPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('notificationService', createNotificationService(app.prisma));
});
