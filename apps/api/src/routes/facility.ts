import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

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

const listFacilitiesSchema = z.object({
  activity: activityTypeSchema.optional(),
  equipment: equipmentTypeSchema.optional(),
  amenity: amenityTypeSchema.optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  maxDistanceKm: z.coerce.number().positive().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  maxCredits: z.coerce.number().positive().optional(),
  limit: z.coerce.number().positive().max(100).optional(),
  offset: z.coerce.number().nonnegative().optional(),
});

const listSlotsSchema = z.object({
  activity: activityTypeSchema.optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  status: z.enum(['OPEN', 'FULL', 'CANCELLED']).optional(),
});

export async function facilityRoutes(app: FastifyInstance) {
  app.get('/', async (request, reply) => {
    const result = listFacilitiesSchema.safeParse(request.query);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const facilities = await app.facilityService.list(result.data);
    return reply.send(facilities);
  });

  app.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };
    const facility = await app.facilityService.getById(id);

    if (!facility) {
      return reply.status(404).send({ error: 'Salle introuvable.' });
    }

    return reply.send(facility);
  });

  app.get('/:id/slots', async (request, reply) => {
    const { id } = request.params as { id: string };
    const result = listSlotsSchema.safeParse(request.query);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const slots = await app.facilityService.listSlots(id, result.data);
    return reply.send(slots);
  });

  app.get('/:facilityId/slots/:slotId', async (request, reply) => {
    const { facilityId, slotId } = request.params as {
      facilityId: string;
      slotId: string;
    };

    const slot = await app.facilityService.getSlotById(facilityId, slotId);

    if (!slot) {
      return reply.status(404).send({ error: 'Créneau introuvable.' });
    }

    return reply.send(slot);
  });
}
