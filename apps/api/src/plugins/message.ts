import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createMessageService, type MessageService } from '../services/message.js';

declare module 'fastify' {
  interface FastifyInstance {
    messageService: MessageService;
  }
}

export const messagePlugin = fp(
  async (app: FastifyInstance) => {
    app.decorate('messageService', createMessageService(app.prisma));
  },
  { name: 'messagePlugin' }
);
