import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { PartnerError } from '../services/partner.js';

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
]);

const createSlotSchema = z.object({
  facilityId: z.string().uuid(),
  activityType: activityTypeSchema,
  startAt: z.string().datetime(),
  endAt: z.string().datetime(),
  capacity: z.number().int().positive(),
  creditCost: z.number().int().positive(),
  gymPayoutMad: z.number().int().positive().optional(),
  cancellationWindowHours: z.number().int().min(0).max(168).default(24),
});

const updateSlotSchema = z.object({
  activityType: activityTypeSchema.optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
  capacity: z.number().int().positive().optional(),
  creditCost: z.number().int().positive().optional(),
  gymPayoutMad: z.number().int().positive().nullable().optional(),
  cancellationWindowHours: z.number().int().min(0).max(168).optional(),
  status: z.enum(['OPEN', 'FULL']).optional(),
});

const equipmentTypeSchema = z.enum([
  'CARDIO',
  'FREE_WEIGHTS',
  'MACHINES',
  'CROSSFIT',
  'BOXING',
  'MAT_AREA',
  'CYCLING',
  'PILATES',
  'CLIMBING',
  'SWIMMING_LANE',
]);

const amenityTypeSchema = z.enum([
  'SAUNA',
  'HAMMAM',
  'JACUZZI',
  'SPA',
  'POOL',
  'SHOWERS',
  'LOCKERS',
  'PARKING',
  'WIFI',
  'BAR',
  'RESTAURANT',
  'SHOP',
  'CHILDCARE',
  'TOWEL_SERVICE',
  'PHYSIO',
]);

const createFacilitySchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  description: z.string().optional(),
  equipment: z.array(equipmentTypeSchema).optional(),
  amenities: z.array(amenityTypeSchema).optional(),
  superficie: z.number().int().positive().optional(),
  openingHours: z.record(z.unknown()).optional(),
  geofencingRadius: z.number().int().min(10).max(500).optional(),
});

const updateFacilitySchema = z.object({
  name: z.string().min(1).optional(),
  description: z.string().optional(),
  address: z.string().min(1).optional(),
  equipment: z.array(equipmentTypeSchema).optional(),
  amenities: z.array(amenityTypeSchema).optional(),
  superficie: z.number().int().positive().optional(),
  openingHours: z.record(z.unknown()).optional(),
  geofencingRadius: z.number().int().min(10).max(500).optional(),
});

const sendPushSchema = z.object({
  facilityId: z.string().uuid().optional(),
  title: z.string().min(1),
  body: z.string().min(1),
  data: z.record(z.unknown()).optional(),
});

export async function partnerRoutes(app: FastifyInstance) {
  const partnerGuard = [app.authenticate, app.authorize(['PARTNER', 'ADMIN'])];
  app.get('/dashboard', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const dashboard = await app.partnerService.getDashboard(authUser.sub);
    return reply.send(dashboard);
  });

  app.get('/slots', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { facilityId } = request.query as { facilityId?: string };
    const slots = await app.partnerService.listSlots(authUser.sub, facilityId);
    return reply.send(slots);
  });

  app.post('/slots', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = createSlotSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const slot = await app.partnerService.createSlot(authUser.sub, result.data);
      return reply.status(201).send(slot);
    } catch (error) {
      if (error instanceof PartnerError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.patch('/slots/:id', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    const result = updateSlotSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const slot = await app.partnerService.updateSlot(authUser.sub, id, result.data);
      return reply.send(slot);
    } catch (error) {
      if (error instanceof PartnerError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.delete('/slots/:id', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };

    try {
      await app.partnerService.cancelSlot(authUser.sub, id);
      return reply.status(204).send();
    } catch (error) {
      if (error instanceof PartnerError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.get('/check-ins', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { facilityId } = request.query as { facilityId?: string };
    const checkIns = await app.partnerService.listCheckIns(authUser.sub, facilityId);
    return reply.send(checkIns);
  });

  app.get('/analytics', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const querySchema = z.object({ days: z.coerce.number().int().min(7).max(90).default(30) });
    const { days } = querySchema.parse(request.query);
    const analytics = await app.partnerService.getAnalytics(authUser.sub, days);
    return reply.send(analytics);
  });

  app.get('/payouts', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const payouts = await app.partnerService.listPayouts(authUser.sub);
    return reply.send(payouts);
  });

  app.get('/payouts/export', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const csv = await app.partnerService.exportPayoutsCsv(authUser.sub);
    const filename = `versements-${new Date().toISOString().slice(0, 10)}.csv`;
    return reply
      .header('Content-Type', 'text/csv; charset=utf-8')
      .header('Content-Disposition', `attachment; filename="${filename}"`)
      .send(csv);
  });

  app.get('/facilities', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const facilities = await app.partnerService.listFacilities(authUser.sub);
    return reply.send(facilities);
  });

  app.post('/facilities', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = createFacilitySchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const facility = await app.partnerService.createFacility(authUser.sub, result.data);
      return reply.status(201).send(facility);
    } catch (error) {
      if (error instanceof PartnerError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.patch('/facilities/:id', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };
    const result = updateFacilitySchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const facility = await app.partnerService.updateFacility(authUser.sub, id, result.data);
      return reply.send(facility);
    } catch (error) {
      if (error instanceof PartnerError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.post('/push', { preHandler: partnerGuard }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = sendPushSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const { sent } = await app.partnerService.sendPush(authUser.sub, result.data);
      return reply.send({ sent });
    } catch (error) {
      if (error instanceof PartnerError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });
}
