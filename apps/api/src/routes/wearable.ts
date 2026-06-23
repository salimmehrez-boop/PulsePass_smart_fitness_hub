import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { WearableError } from '../services/wearable.js';

const wearableProviderSchema = z.enum([
  'APPLE_HEALTH',
  'GOOGLE_HEALTH_CONNECT',
  'GARMIN',
  'FITBIT',
]);

const connectSchema = z.object({
  provider: wearableProviderSchema,
  connected: z.boolean(),
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
  scopes: z.array(z.string()).optional(),
});

const statsQuerySchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

const wearableMetricSchema = z.enum([
  'STEPS',
  'ACTIVE_MINUTES',
  'CALORIES_BURNED',
  'WORKOUTS',
  'DISTANCE_METERS',
]);

const syncDataPointSchema = z.object({
  provider: wearableProviderSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  metric: wearableMetricSchema,
  value: z.number(),
  source: z.string().optional(),
});

const syncSchema = z.object({
  points: z.array(syncDataPointSchema),
});

export async function wearableRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const connections = await app.wearableService.listConnections(authUser.sub);
    return reply.send(connections);
  });

  app.post('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = connectSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const connection = await app.wearableService.connect(authUser.sub, result.data);
      return reply.send(connection);
    } catch (error) {
      if (error instanceof WearableError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.delete('/:provider', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const params = request.params as { provider: string };
    const parsed = wearableProviderSchema.safeParse(params.provider);

    if (!parsed.success) {
      return reply.status(400).send({ error: 'Fournisseur inconnu.' });
    }

    await app.wearableService.disconnect(authUser.sub, parsed.data);
    return reply.status(204).send();
  });

  app.post('/sync', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = syncSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const count = await app.wearableService.syncDataPoints(authUser.sub, result.data.points);
      return reply.send({ synced: count });
    } catch (error) {
      if (error instanceof WearableError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.get('/health-score', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const score = await app.wearableService.getHealthScore(authUser.sub);
    return reply.send(score);
  });

  app.get('/stats', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const query = statsQuerySchema.safeParse(request.query);

    if (!query.success) {
      return reply.status(400).send({ error: query.error.flatten() });
    }

    try {
      const stats = await app.wearableService.getStats(authUser.sub, query.data.date);
      return reply.send(stats);
    } catch (error) {
      if (error instanceof WearableError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });
}
