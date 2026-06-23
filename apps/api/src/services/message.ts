import type { PrismaClient } from '@prisma/client';

export interface MessageItem {
  id: string;
  senderId: string;
  receiverId: string;
  conversationId: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

export interface ConversationItem {
  conversationId: string;
  otherUser: { id: string; firstName: string | null; lastName: string | null };
  lastMessage: MessageItem;
  unreadCount: number;
}

export interface MessageService {
  sendMessage(senderId: string, receiverId: string, content: string): Promise<MessageItem>;
  getConversation(userId: string, conversationId: string): Promise<MessageItem[]>;
  listConversations(userId: string): Promise<ConversationItem[]>;
  markConversationRead(userId: string, conversationId: string): Promise<void>;
}

export function makeConversationId(userIdA: string, userIdB: string): string {
  return [userIdA, userIdB].sort().join(':');
}

export class MessageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MessageError';
  }
}

export function createMessageService(prisma: PrismaClient): MessageService {
  return {
    async sendMessage(senderId, receiverId, content) {
      if (senderId === receiverId) {
        throw new MessageError('Vous ne pouvez pas vous envoyer un message.');
      }

      const receiver = await prisma.user.findUnique({ where: { id: receiverId } });
      if (!receiver) {
        throw new MessageError('Destinataire introuvable.');
      }

      const conversationId = makeConversationId(senderId, receiverId);
      const message = await prisma.message.create({
        data: { senderId, receiverId, conversationId, content, type: 'TEXT' },
      });

      return {
        id: message.id,
        senderId: message.senderId,
        receiverId: message.receiverId,
        conversationId: message.conversationId,
        content: message.content,
        readAt: message.readAt?.toISOString() ?? null,
        createdAt: message.createdAt.toISOString(),
      };
    },

    async getConversation(userId, conversationId) {
      // Verify the user belongs to this conversation
      const [idA, idB] = conversationId.split(':');
      if (userId !== idA && userId !== idB) {
        throw new MessageError('Accès refusé.');
      }

      const messages = await prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: 'asc' },
      });

      return messages.map(m => ({
        id: m.id,
        senderId: m.senderId,
        receiverId: m.receiverId,
        conversationId: m.conversationId,
        content: m.content,
        readAt: m.readAt?.toISOString() ?? null,
        createdAt: m.createdAt.toISOString(),
      }));
    },

    async listConversations(userId) {
      // Limit to recent messages to find conversations (avoids full table scan)
      const messages = await prisma.message.findMany({
        where: { OR: [{ senderId: userId }, { receiverId: userId }] },
        orderBy: { createdAt: 'desc' },
        take: 500,
      });

      const seen = new Set<string>();
      const latestByConversation: typeof messages = [];
      for (const m of messages) {
        if (!seen.has(m.conversationId)) {
          seen.add(m.conversationId);
          latestByConversation.push(m);
        }
      }

      const conversationIds = latestByConversation.map(m => m.conversationId);

      // Single aggregation query instead of N individual count queries
      const unreadAgg = await prisma.message.groupBy({
        by: ['conversationId'],
        where: { conversationId: { in: conversationIds }, receiverId: userId, readAt: null },
        _count: { id: true },
      });
      const unreadMap = new Map(unreadAgg.map(r => [r.conversationId, r._count.id]));

      const otherUserIds = latestByConversation.map(m =>
        m.senderId === userId ? m.receiverId : m.senderId
      );
      const users = await prisma.user.findMany({
        where: { id: { in: otherUserIds } },
        select: { id: true, firstName: true, lastName: true },
      });
      const userMap = new Map(users.map(u => [u.id, u]));

      const conversations: ConversationItem[] = [];
      for (const lastMsg of latestByConversation) {
        const otherUserId = lastMsg.senderId === userId ? lastMsg.receiverId : lastMsg.senderId;
        const otherUser = userMap.get(otherUserId);
        if (!otherUser) continue;

        conversations.push({
          conversationId: lastMsg.conversationId,
          otherUser,
          lastMessage: {
            id: lastMsg.id,
            senderId: lastMsg.senderId,
            receiverId: lastMsg.receiverId,
            conversationId: lastMsg.conversationId,
            content: lastMsg.content,
            readAt: lastMsg.readAt?.toISOString() ?? null,
            createdAt: lastMsg.createdAt.toISOString(),
          },
          unreadCount: unreadMap.get(lastMsg.conversationId) ?? 0,
        });
      }

      return conversations;
    },

    async markConversationRead(userId, conversationId) {
      await prisma.message.updateMany({
        where: { conversationId, receiverId: userId, readAt: null },
        data: { readAt: new Date() },
      });
    },
  };
}
