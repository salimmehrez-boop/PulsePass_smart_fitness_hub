import type { PrismaClient, BuddyConnectionStatus } from '@prisma/client';

export class BuddyConnectionError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'CONFLICT' | 'FORBIDDEN' = 'NOT_FOUND'
  ) {
    super(message);
    this.name = 'BuddyConnectionError';
  }
}

const EXPO_PUSH_URL = 'https://exp.host/--/expo-push-notification-service/api/push/send';

async function pushToUser(
  prisma: PrismaClient,
  userId: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {}
) {
  const device = await prisma.device.findFirst({
    where: { userId, pushToken: { not: null } },
    orderBy: { lastActiveAt: 'desc' },
    select: { pushToken: true },
  });
  if (!device?.pushToken) return;
  fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify([{ to: device.pushToken, title, body, data, sound: 'default' }]),
  }).catch(() => {});
}

export interface BuddyConnectionItem {
  id: string;
  status: BuddyConnectionStatus;
  message: string | null;
  createdAt: string;
  buddy: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    avatarUrl: string | null;
  };
}

export function createBuddyConnectionService(prisma: PrismaClient) {
  async function sendRequest(requesterId: string, addresseeId: string, message?: string) {
    if (requesterId === addresseeId) {
      throw new BuddyConnectionError(
        'Vous ne pouvez pas vous envoyer une demande.',
        'CONFLICT'
      );
    }

    const addressee = await prisma.user.findUnique({
      where: { id: addresseeId },
      select: { id: true, firstName: true },
    });
    if (!addressee) throw new BuddyConnectionError('Utilisateur introuvable.', 'NOT_FOUND');

    const existing = await prisma.buddyConnection.findFirst({
      where: {
        OR: [
          { requesterId, addresseeId },
          { requesterId: addresseeId, addresseeId: requesterId },
        ],
      },
    });
    if (existing) {
      if (existing.status === 'ACCEPTED') {
        throw new BuddyConnectionError('Vous êtes déjà buddies.', 'CONFLICT');
      }
      if (existing.status === 'PENDING') {
        throw new BuddyConnectionError('Une demande est déjà en attente.', 'CONFLICT');
      }
      if (existing.status === 'BLOCKED') {
        throw new BuddyConnectionError('Action impossible.', 'FORBIDDEN');
      }
    }

    const requester = await prisma.user.findUnique({
      where: { id: requesterId },
      select: { firstName: true, lastName: true },
    });

    const conn = await prisma.buddyConnection.create({
      data: { requesterId, addresseeId, message, status: 'PENDING' },
    });

    const senderName = [requester?.firstName, requester?.lastName].filter(Boolean).join(' ') || 'Quelqu\'un';
    pushToUser(prisma, addresseeId, 'Nouvelle demande de buddy', `${senderName} veut devenir ton buddy.`, {
      type: 'BUDDY_REQUEST',
      connectionId: conn.id,
    });

    return conn;
  }

  async function respond(addresseeId: string, connectionId: string, accept: boolean) {
    const conn = await prisma.buddyConnection.findUnique({ where: { id: connectionId } });
    if (!conn) throw new BuddyConnectionError('Demande introuvable.', 'NOT_FOUND');
    if (conn.addresseeId !== addresseeId) throw new BuddyConnectionError('Accès refusé.', 'FORBIDDEN');
    if (conn.status !== 'PENDING') throw new BuddyConnectionError('Cette demande a déjà été traitée.', 'CONFLICT');

    const updated = await prisma.buddyConnection.update({
      where: { id: connectionId },
      data: { status: accept ? 'ACCEPTED' : 'BLOCKED', updatedAt: new Date() },
    });

    if (accept) {
      const addressee = await prisma.user.findUnique({
        where: { id: addresseeId },
        select: { firstName: true, lastName: true },
      });
      const name = [addressee?.firstName, addressee?.lastName].filter(Boolean).join(' ') || 'Quelqu\'un';
      pushToUser(prisma, conn.requesterId, 'Demande acceptée !', `${name} a accepté ta demande de buddy.`, {
        type: 'BUDDY_ACCEPTED',
        connectionId,
      });
    }

    return updated;
  }

  async function listBuddies(userId: string): Promise<BuddyConnectionItem[]> {
    const connections = await prisma.buddyConnection.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ requesterId: userId }, { addresseeId: userId }],
      },
      include: {
        requester: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        addressee: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return connections.map(c => {
      const buddy = c.requesterId === userId ? c.addressee : c.requester;
      return {
        id: c.id,
        status: c.status,
        message: c.message,
        createdAt: c.createdAt.toISOString(),
        buddy,
      };
    });
  }

  async function listRequests(userId: string): Promise<BuddyConnectionItem[]> {
    const connections = await prisma.buddyConnection.findMany({
      where: { addresseeId: userId, status: 'PENDING' },
      include: {
        requester: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return connections.map(c => ({
      id: c.id,
      status: c.status,
      message: c.message,
      createdAt: c.createdAt.toISOString(),
      buddy: c.requester,
    }));
  }

  async function remove(userId: string, connectionId: string) {
    const conn = await prisma.buddyConnection.findUnique({ where: { id: connectionId } });
    if (!conn) throw new BuddyConnectionError('Connexion introuvable.', 'NOT_FOUND');
    if (conn.requesterId !== userId && conn.addresseeId !== userId) {
      throw new BuddyConnectionError('Accès refusé.', 'FORBIDDEN');
    }
    await prisma.buddyConnection.delete({ where: { id: connectionId } });
  }

  async function getStatus(userA: string, userB: string) {
    const conn = await prisma.buddyConnection.findFirst({
      where: {
        OR: [
          { requesterId: userA, addresseeId: userB },
          { requesterId: userB, addresseeId: userA },
        ],
      },
    });
    return {
      status: conn?.status ?? null,
      connectionId: conn?.id ?? null,
      isSentByMe: conn?.requesterId === userA,
    };
  }

  return { sendRequest, respond, listBuddies, listRequests, remove, getStatus };
}

export type BuddyConnectionService = ReturnType<typeof createBuddyConnectionService>;
