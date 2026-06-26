import type { PrismaClient } from '@prisma/client';
import type { Server as SocketServer } from 'socket.io';
import { Redis } from 'ioredis';
import { FORBIDDEN_WORDS } from '../config/moderation.js';

export class WallError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT'
  ) {
    super(message);
    this.name = 'WallError';
  }
}

const POST_PAGE_SIZE = 20;
const REPLY_PAGE_SIZE = 50;


const RATE_LIMIT_POSTS_PER_HOUR = 5;

function encodeWallCursorRecent(createdAt: Date, id: string) {
  return Buffer.from(`r:${createdAt.toISOString()}|${id}`).toString('base64url');
}

function encodeWallCursorPopular(likes: number, id: string) {
  return Buffer.from(`p:${likes}|${id}`).toString('base64url');
}

function decodeWallCursor(cursor: string): {
  kind: 'recent' | 'popular';
  createdAt: Date;
  likes: number;
  id: string;
} {
  const raw = Buffer.from(cursor, 'base64url').toString();
  const prefix = raw.startsWith('p:') ? 'popular' : raw.startsWith('r:') ? 'recent' : null;
  const withoutPrefix =
    prefix === 'popular' ? raw.slice(2) : prefix === 'recent' ? raw.slice(2) : raw;
  const [tsOrLikes, id] = withoutPrefix.split('|');
  return {
    kind: prefix ?? 'recent',
    createdAt: new Date(tsOrLikes),
    likes: Number(tsOrLikes),
    id,
  };
}

async function assertAccess(prisma: PrismaClient, userId: string, eventId: string): Promise<void> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { organizerId: true },
  });
  if (!event) throw new WallError('Événement introuvable.', 'NOT_FOUND');
  if (event.organizerId === userId) return;

  const reg = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { status: true },
  });
  if (!reg || reg.status !== 'CONFIRMED') {
    throw new WallError('Seuls les participants confirmés peuvent accéder au mur.', 'FORBIDDEN');
  }
}

function containsForbiddenWords(text: string): boolean {
  const lower = text.toLowerCase();
  return FORBIDDEN_WORDS.some(word => lower.includes(word));
}

class LikeTracker {
  private memory = new Map<string, Set<string>>();

  constructor(private redis?: Redis) {}

  async hasLiked(postId: string, userId: string): Promise<boolean> {
    if (this.redis) {
      return (await this.redis.sismember(`wall:likes:${postId}`, userId)) === 1;
    }
    return this.memory.get(postId)?.has(userId) ?? false;
  }

  async recordLike(postId: string, userId: string): Promise<void> {
    if (this.redis) {
      await this.redis.sadd(`wall:likes:${postId}`, userId);
      return;
    }
    const set = this.memory.get(postId) ?? new Set<string>();
    set.add(userId);
    this.memory.set(postId, set);
  }
}

class WallRateLimiter {
  private memory = new Map<string, number[]>();

  constructor(private redis?: Redis) {}

  async check(userId: string): Promise<boolean> {
    const key = `wall:rate:${userId}`;
    const now = Date.now();
    const windowStart = now - 60 * 60 * 1000;

    if (this.redis) {
      const pipeline = this.redis.pipeline();
      pipeline.zremrangebyscore(key, 0, windowStart);
      pipeline.zcard(key);
      const [, countResult] = (await pipeline.exec()) ?? [];
      const count = (countResult?.[1] as number) ?? 0;
      return count < RATE_LIMIT_POSTS_PER_HOUR;
    }

    const timestamps = this.memory.get(key) ?? [];
    const valid = timestamps.filter(ts => ts > windowStart);
    this.memory.set(key, valid);
    return valid.length < RATE_LIMIT_POSTS_PER_HOUR;
  }

  async record(userId: string): Promise<void> {
    const key = `wall:rate:${userId}`;
    const now = Date.now();

    if (this.redis) {
      const pipeline = this.redis.pipeline();
      pipeline.zadd(key, now, `${now}-${Math.random().toString(36).slice(2)}`);
      pipeline.pexpire(key, 60 * 60 * 1000);
      await pipeline.exec();
      return;
    }

    const timestamps = this.memory.get(key) ?? [];
    timestamps.push(now);
    this.memory.set(key, timestamps);
  }
}

export interface ListPostsOptions {
  cursor?: string;
  limit?: number;
  sortBy?: 'recent' | 'popular';
  organizerOnly?: boolean;
  includeArchived?: boolean;
}

export function createWallService(prisma: PrismaClient, io?: SocketServer, redis?: Redis) {
  const rateLimiter = new WallRateLimiter(redis);
  const likeTracker = new LikeTracker(redis);

  async function listPosts(userId: string, eventId: string, options: ListPostsOptions = {}) {
    await assertAccess(prisma, userId, eventId);

    const {
      cursor,
      limit = POST_PAGE_SIZE,
      sortBy = 'recent',
      organizerOnly = false,
      includeArchived = false,
    } = options;
    const take = Math.min(limit, 50);

    let where: Record<string, unknown> = { eventId };

    if (!includeArchived) {
      where.archivedAt = null;
    }

    if (organizerOnly) {
      const event = await prisma.event.findUnique({
        where: { id: eventId },
        select: { organizerId: true },
      });
      if (!event) throw new WallError('Événement introuvable.', 'NOT_FOUND');
      where = { ...where, authorId: event.organizerId };
    }

    let cursorCondition: Record<string, unknown> = {};
    if (cursor) {
      const decoded = decodeWallCursor(cursor);
      if (sortBy === 'popular') {
        const likes = decoded.kind === 'popular' ? decoded.likes : decoded.createdAt.getTime();
        cursorCondition = {
          OR: [{ likes: { lt: likes } }, { likes, id: { lt: decoded.id } }],
        };
      } else {
        const createdAt = decoded.kind === 'recent' ? decoded.createdAt : new Date(decoded.likes);
        cursorCondition = {
          OR: [{ createdAt: { lt: createdAt } }, { createdAt, id: { lt: decoded.id } }],
        };
      }
    }

    const orderBy =
      sortBy === 'popular'
        ? [{ likes: 'desc' as const }, { createdAt: 'desc' as const }]
        : [{ createdAt: 'desc' as const }, { id: 'desc' as const }];

    const posts = await prisma.eventWallPost.findMany({
      where: { ...where, ...cursorCondition },
      orderBy,
      take,
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          take: REPLY_PAGE_SIZE,
          include: {
            author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          },
        },
        _count: { select: { replies: true } },
      },
    });

    const last = posts[posts.length - 1];
    const nextCursor =
      posts.length === take
        ? sortBy === 'popular'
          ? encodeWallCursorPopular(last.likes, last.id)
          : encodeWallCursorRecent(last.createdAt, last.id)
        : null;

    return { posts, nextCursor };
  }

  async function createPost(
    userId: string,
    eventId: string,
    content: string,
    photoUrls: string[] = []
  ) {
    await assertAccess(prisma, userId, eventId);

    const allowed = await rateLimiter.check(userId);
    if (!allowed) {
      throw new WallError(
        `Limite de ${RATE_LIMIT_POSTS_PER_HOUR} posts par heure atteinte.`,
        'FORBIDDEN'
      );
    }

    if (containsForbiddenWords(content)) {
      throw new WallError('Votre message contient des termes non autorisés.', 'FORBIDDEN');
    }

    const post = await prisma.eventWallPost.create({
      data: { eventId, authorId: userId, content, photoUrls },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    await rateLimiter.record(userId);

    io?.to(`event:${eventId}:wall`).emit('event:wall:new', post);

    return post;
  }

  async function likePost(postId: string, userId: string) {
    const post = await prisma.eventWallPost.findUnique({ where: { id: postId } });
    if (!post) throw new WallError('Post introuvable.', 'NOT_FOUND');

    if (await likeTracker.hasLiked(postId, userId)) {
      return { id: post.id, likes: post.likes, eventId: post.eventId, alreadyLiked: true };
    }

    const updated = await prisma.eventWallPost.update({
      where: { id: postId },
      data: { likes: { increment: 1 } },
      select: { id: true, likes: true, eventId: true },
    });

    await likeTracker.recordLike(postId, userId);

    io?.to(`event:${post.eventId}:wall`).emit('event:wall:like', {
      postId: updated.id,
      likes: updated.likes,
    });

    return { ...updated, alreadyLiked: false };
  }

  async function deletePost(userId: string, postId: string, isAdmin: boolean) {
    const post = await prisma.eventWallPost.findUnique({
      where: { id: postId },
      select: { authorId: true, eventId: true },
    });
    if (!post) throw new WallError('Post introuvable.', 'NOT_FOUND');

    const event = await prisma.event.findUnique({
      where: { id: post.eventId },
      select: { organizerId: true },
    });

    const isOrganizer = event?.organizerId === userId;
    if (!isAdmin && post.authorId !== userId && !isOrganizer) {
      throw new WallError('Vous ne pouvez supprimer que vos propres posts.', 'FORBIDDEN');
    }

    await prisma.eventWallPost.delete({ where: { id: postId } });

    io?.to(`event:${post.eventId}:wall`).emit('event:wall:delete', { postId });
  }

  async function createReply(userId: string, postId: string, content: string) {
    const post = await prisma.eventWallPost.findUnique({
      where: { id: postId },
      select: { eventId: true },
    });
    if (!post) throw new WallError('Post introuvable.', 'NOT_FOUND');

    await assertAccess(prisma, userId, post.eventId);

    if (containsForbiddenWords(content)) {
      throw new WallError('Votre message contient des termes non autorisés.', 'FORBIDDEN');
    }

    const reply = await prisma.eventWallReply.create({
      data: { postId, authorId: userId, content },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    io?.to(`event:${post.eventId}:wall`).emit('event:wall:reply', { postId, reply });

    return reply;
  }

  async function deleteReply(userId: string, replyId: string, isAdmin: boolean) {
    const reply = await prisma.eventWallReply.findUnique({
      where: { id: replyId },
      select: { authorId: true, postId: true },
    });
    if (!reply) throw new WallError('Réponse introuvable.', 'NOT_FOUND');

    const post = await prisma.eventWallPost.findUnique({
      where: { id: reply.postId },
      select: { eventId: true, authorId: true },
    });

    const event = await prisma.event.findUnique({
      where: { id: post?.eventId },
      select: { organizerId: true },
    });

    const isOrganizer = event?.organizerId === userId;
    if (!isAdmin && reply.authorId !== userId && !isOrganizer) {
      throw new WallError('Vous ne pouvez supprimer que vos propres réponses.', 'FORBIDDEN');
    }

    await prisma.eventWallReply.delete({ where: { id: replyId } });

    if (post) {
      io?.to(`event:${post.eventId}:wall`).emit('event:wall:delete-reply', {
        postId: reply.postId,
        replyId,
      });
    }
  }

  async function getLeaderboard(userId: string, eventId: string, limit = 50) {
    await assertAccess(prisma, userId, eventId);

    const registrations = await prisma.eventRegistration.findMany({
      where: { eventId, status: 'CONFIRMED' },
      select: { userId: true },
    });
    const participantIds = registrations.map(r => r.userId);

    const since = new Date();
    since.setDate(since.getDate() - 30);
    const sinceStr = since.toISOString().slice(0, 10);

    const dataPoints = await prisma.wearableDataPoint.groupBy({
      by: ['userId'],
      where: {
        userId: { in: participantIds },
        metric: 'DISTANCE_METERS',
        date: { gte: sinceStr },
      },
      _sum: { value: true },
    });

    const users = await prisma.user.findMany({
      where: { id: { in: participantIds } },
      select: { id: true, firstName: true, lastName: true, avatarUrl: true },
    });
    const userMap = new Map(users.map(u => [u.id, u]));

    const leaderboard = dataPoints
      .map(dp => {
        const user = userMap.get(dp.userId);
        return {
          userId: dp.userId,
          firstName: user?.firstName ?? null,
          lastName: user?.lastName ?? null,
          avatarUrl: user?.avatarUrl ?? null,
          distanceMeters: dp._sum.value ?? 0,
          distanceKm: Math.round(((dp._sum.value ?? 0) / 1000) * 10) / 10,
        };
      })
      .sort((a, b) => b.distanceMeters - a.distanceMeters)
      .slice(0, limit);

    return { leaderboard };
  }

  async function archiveEventWall(eventId: string) {
    const archiveCutoff = new Date();
    await prisma.eventWallPost.updateMany({
      where: { eventId, archivedAt: null },
      data: { archivedAt: archiveCutoff },
    });

    io?.to(`event:${eventId}:wall`).emit('event:wall:archived', {
      eventId,
      archivedAt: archiveCutoff,
    });
  }

  async function purgeArchivedPosts(eventId?: string) {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const where: Record<string, unknown> = {
      archivedAt: { lt: thirtyDaysAgo },
    };
    if (eventId) {
      where.eventId = eventId;
    }

    await prisma.eventWallPost.deleteMany({ where });
  }

  return {
    listPosts,
    createPost,
    likePost,
    deletePost,
    createReply,
    deleteReply,
    getLeaderboard,
    archiveEventWall,
    purgeArchivedPosts,
  };
}

export type WallService = ReturnType<typeof createWallService>;
