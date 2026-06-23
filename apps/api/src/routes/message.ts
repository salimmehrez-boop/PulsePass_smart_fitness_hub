import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { MessageError, makeConversationId } from '../services/message.js';

const sendSchema = z.object({
  receiverId: z.string().uuid(),
  content: z.string().min(1).max(2000),
});

export async function messageRoutes(app: FastifyInstance) {
  app.post('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = sendSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const message = await app.messageService.sendMessage(
        authUser.sub,
        result.data.receiverId,
        result.data.content
      );
      // Push to receiver's personal room in real-time
      app.io.to(result.data.receiverId).emit('message:new', message);
      return reply.status(201).send(message);
    } catch (error) {
      if (error instanceof MessageError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.get('/conversations', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const conversations = await app.messageService.listConversations(authUser.sub);
    return reply.send(conversations);
  });

  app.get(
    '/conversations/:otherUserId',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const authUser = getAuthUser(request);
      const { otherUserId } = request.params as { otherUserId: string };
      const conversationId = makeConversationId(authUser.sub, otherUserId);

      try {
        const messages = await app.messageService.getConversation(authUser.sub, conversationId);
        await app.messageService.markConversationRead(authUser.sub, conversationId);
        return reply.send(messages);
      } catch (error) {
        if (error instanceof MessageError) {
          return reply.status(403).send({ error: error.message });
        }
        throw error;
      }
    }
  );
}
