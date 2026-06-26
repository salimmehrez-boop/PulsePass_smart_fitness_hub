import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { WallError } from '../services/wall.js';

const createPostSchema = z.object({
  content: z.string().min(1).max(2000),
  photoUrls: z.array(z.string().url()).max(5).optional(),
});

const createReplySchema = z.object({
  content: z.string().min(1).max(1000),
});

const listQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  sortBy: z.enum(['recent', 'popular']).optional(),
  organizerOnly: z.enum(['true', 'false']).optional(),
});

export async function wallRoutes(app: FastifyInstance) {
  // GET /events/:eventId/wall
  app.get('/:eventId/wall', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { eventId } = request.params as { eventId: string };
    const authUser = getAuthUser(request);
    const q = listQuerySchema.safeParse(request.query);
    if (!q.success) return reply.status(400).send({ error: q.error.flatten() });

    try {
      const result = await app.wallService.listPosts(authUser.sub, eventId, {
        cursor: q.data.cursor,
        limit: q.data.limit,
        sortBy: q.data.sortBy,
        organizerOnly: q.data.organizerOnly === 'true',
      });
      return reply.send(result);
    } catch (e) {
      if (e instanceof WallError)
        return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
      throw e;
    }
  });

  // POST /events/:eventId/wall
  app.post('/:eventId/wall', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { eventId } = request.params as { eventId: string };
    const authUser = getAuthUser(request);
    const body = createPostSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const post = await app.wallService.createPost(
        authUser.sub,
        eventId,
        body.data.content,
        body.data.photoUrls
      );
      return reply.status(201).send(post);
    } catch (e) {
      if (e instanceof WallError)
        return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
      throw e;
    }
  });

  // POST /events/:eventId/wall/:postId/like
  app.post(
    '/:eventId/wall/:postId/like',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { postId } = request.params as { eventId: string; postId: string };
      const authUser = getAuthUser(request);
      try {
        const result = await app.wallService.likePost(postId, authUser.sub);
        return reply.send(result);
      } catch (e) {
        if (e instanceof WallError) return reply.status(404).send({ error: e.message });
        throw e;
      }
    }
  );

  // DELETE /events/:eventId/wall/:postId
  app.delete(
    '/:eventId/wall/:postId',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { postId } = request.params as { eventId: string; postId: string };
      const authUser = getAuthUser(request);
      const isAdmin = authUser.role === 'ADMIN';

      try {
        await app.wallService.deletePost(authUser.sub, postId, isAdmin);
        return reply.status(204).send();
      } catch (e) {
        if (e instanceof WallError)
          return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
        throw e;
      }
    }
  );

  // POST /events/:eventId/wall/:postId/replies
  app.post(
    '/:eventId/wall/:postId/replies',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { postId } = request.params as { eventId: string; postId: string };
      const authUser = getAuthUser(request);
      const body = createReplySchema.safeParse(request.body);
      if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

      try {
        const reply_ = await app.wallService.createReply(authUser.sub, postId, body.data.content);
        return reply.status(201).send(reply_);
      } catch (e) {
        if (e instanceof WallError)
          return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
        throw e;
      }
    }
  );

  // DELETE /events/:eventId/wall/:postId/replies/:replyId
  app.delete(
    '/:eventId/wall/:postId/replies/:replyId',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { replyId } = request.params as { eventId: string; postId: string; replyId: string };
      const authUser = getAuthUser(request);
      const isAdmin = authUser.role === 'ADMIN';

      try {
        await app.wallService.deleteReply(authUser.sub, replyId, isAdmin);
        return reply.status(204).send();
      } catch (e) {
        if (e instanceof WallError)
          return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
        throw e;
      }
    }
  );

  // GET /events/:eventId/wall/leaderboard
  app.get(
    '/:eventId/wall/leaderboard',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { eventId } = request.params as { eventId: string };
      const authUser = getAuthUser(request);

      try {
        const result = await app.wallService.getLeaderboard(authUser.sub, eventId);
        return reply.send(result);
      } catch (e) {
        if (e instanceof WallError)
          return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
        throw e;
      }
    }
  );
}
