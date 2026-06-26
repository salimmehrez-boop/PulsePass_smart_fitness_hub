import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { EventError, EventForbiddenError, EventNotFoundError } from '../services/event.js';
import { scheduleWallArchive, cancelWallArchive } from '../lib/wallArchiveScheduler.js';

function handleEventError(error: unknown, reply: FastifyReply): never {
  if (error instanceof EventForbiddenError) {
    reply.status(403).send({ error: error.message });
  } else if (error instanceof EventNotFoundError) {
    reply.status(404).send({ error: error.message });
  } else if (error instanceof EventError) {
    reply.status(400).send({ error: error.message });
  }
  throw error;
}

const activityTypeSchema = z.enum([
  'YOGA',
  'PADEL',
  'SWIMMING',
  'CROSSFIT',
  'RUNNING',
  'PILATES',
  'MUSCULATION',
  'BOXING',
  'DANCE',
  'TRIATHLON',
  'CYCLING',
  'HIKING',
  'TENNIS',
  'FOOTBALL',
]);

const createEventSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(10).max(5000),
  category: z.enum(['OFFICIAL_COMPETITION', 'SOCIAL_LEISURE']),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'EXPERT']),
  activityType: activityTypeSchema,
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  address: z.string().min(5),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  capacity: z.number().int().min(1).max(10000),
  price: z.number().int().min(0).optional(),
  requiresMedical: z.boolean().optional(),
  coverPhotoUrl: z.string().url().optional(),
  routeGeoJson: z.unknown().optional(),
  customFormFields: z.array(z.unknown()).optional(),
});

const updateEventSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  description: z.string().min(10).max(5000).optional(),
  capacity: z.number().int().min(1).optional(),
  price: z.number().int().min(0).optional(),
  requiresMedical: z.boolean().optional(),
  coverPhotoUrl: z.string().url().optional(),
  routeGeoJson: z.unknown().optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'FULL', 'ONGOING', 'COMPLETED', 'CANCELLED']).optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
});

const listEventsSchema = z.object({
  category: z.enum(['OFFICIAL_COMPETITION', 'SOCIAL_LEISURE']).optional(),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'EXPERT']).optional(),
  activityType: activityTypeSchema.optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'FULL', 'ONGOING', 'COMPLETED', 'CANCELLED']).optional(),
  search: z.string().max(100).optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().positive().optional(),
  startFrom: z.string().datetime().optional(),
  startTo: z.string().datetime().optional(),
  maxPrice: z.coerce.number().int().min(0).optional(),
  sortBy: z.enum(['date', 'price', 'popularity']).optional(),
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export async function eventRoutes(app: FastifyInstance) {
  const authGuard = [app.authenticate];
  const organizerGuard = [app.authenticate, app.authorize(['PARTNER', 'ADMIN'])];

  // GET /events — public listing with filters
  app.get('/', async (request, reply) => {
    const result = listEventsSchema.safeParse(request.query);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const filters = {
      ...result.data,
      startFrom: result.data.startFrom ? new Date(result.data.startFrom) : undefined,
      startTo: result.data.startTo ? new Date(result.data.startTo) : undefined,
    };

    const events = await app.eventService.list(filters);
    return reply.send(events);
  });

  // GET /events/:id — public detail
  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    try {
      const event = await app.eventService.findById(id);
      return reply.send(event);
    } catch (error) {
      return handleEventError(error, reply);
    }
  });

  // POST /events — create (PARTNER or ADMIN)
  app.post('/', { preHandler: organizerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = createEventSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const event = await app.eventService.create(authUser.sub, {
        ...result.data,
        startAt: new Date(result.data.startAt),
        endAt: new Date(result.data.endAt),
      });
      await scheduleWallArchive(event.id, new Date(event.endAt));
      return reply.status(201).send(event);
    } catch (error) {
      return handleEventError(error, reply);
    }
  });

  // PATCH /events/:id — update (organizer or ADMIN)
  app.patch('/:id', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    const result = updateEventSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const isAdmin = authUser.role === 'ADMIN';
      const input = {
        ...result.data,
        startAt: result.data.startAt ? new Date(result.data.startAt) : undefined,
        endAt: result.data.endAt ? new Date(result.data.endAt) : undefined,
      };
      const event = await app.eventService.update(authUser.sub, id, input, isAdmin);
      if (input.endAt) {
        await scheduleWallArchive(event.id, input.endAt);
      }
      return reply.send(event);
    } catch (error) {
      return handleEventError(error, reply);
    }
  });

  // POST /events/:id/publish
  app.post('/:id/publish', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    try {
      const isAdmin = authUser.role === 'ADMIN';
      const event = await app.eventService.publish(authUser.sub, id, isAdmin);
      return reply.send(event);
    } catch (error) {
      return handleEventError(error, reply);
    }
  });

  // DELETE /events/:id — cancel
  app.delete('/:id', { preHandler: authGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    try {
      const isAdmin = authUser.role === 'ADMIN';
      await app.eventService.cancel(authUser.sub, id, isAdmin);
      await cancelWallArchive(id);
      return reply.status(204).send();
    } catch (error) {
      return handleEventError(error, reply);
    }
  });
}
