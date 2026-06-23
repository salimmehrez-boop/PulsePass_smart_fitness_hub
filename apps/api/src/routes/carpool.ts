import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { CarpoolError } from '../services/carpool.js';

const createOfferSchema = z.object({
  departureCity: z.string().min(1).max(100),
  departureAt: z.string().datetime(),
  seats: z.number().int().min(1).max(8),
  acceptsBike: z.boolean().optional(),
  departureLatitude: z.number().min(-90).max(90).optional(),
  departureLongitude: z.number().min(-180).max(180).optional(),
});

const listQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  maxDistanceKm: z.coerce.number().positive().optional(),
});

const contactSchema = z.object({
  message: z.string().max(1000).optional(),
});

export async function carpoolRoutes(app: FastifyInstance) {
  // GET /events/:eventId/carpool
  app.get('/:eventId/carpool', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { eventId } = request.params as { eventId: string };
    const authUser = getAuthUser(request);
    const q = listQuerySchema.safeParse(request.query);
    if (!q.success) return reply.status(400).send({ error: q.error.flatten() });

    try {
      const offers = await app.carpoolService.listOffers(eventId, authUser.sub, {
        passengerLat: q.data.lat,
        passengerLng: q.data.lng,
        maxDistanceKm: q.data.maxDistanceKm,
      });
      return reply.send(offers);
    } catch (e) {
      if (e instanceof CarpoolError)
        return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
      throw e;
    }
  });

  // POST /events/:eventId/carpool
  app.post('/:eventId/carpool', { preHandler: [app.authenticate] }, async (request, reply) => {
    const { eventId } = request.params as { eventId: string };
    const authUser = getAuthUser(request);
    const body = createOfferSchema.safeParse(request.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const offer = await app.carpoolService.createOffer(authUser.sub, eventId, body.data);
      return reply.status(201).send(offer);
    } catch (e) {
      if (e instanceof CarpoolError)
        return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
      throw e;
    }
  });

  // DELETE /events/:eventId/carpool/:offerId
  app.delete(
    '/:eventId/carpool/:offerId',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { offerId } = request.params as { eventId: string; offerId: string };
      const authUser = getAuthUser(request);
      const isAdmin = authUser.role === 'ADMIN';

      try {
        await app.carpoolService.deleteOffer(authUser.sub, offerId, isAdmin);
        return reply.status(204).send();
      } catch (e) {
        if (e instanceof CarpoolError)
          return reply.status(e.code === 'NOT_FOUND' ? 404 : 403).send({ error: e.message });
        throw e;
      }
    }
  );

  // POST /events/:eventId/carpool/:offerId/contact
  app.post(
    '/:eventId/carpool/:offerId/contact',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const { offerId } = request.params as { eventId: string; offerId: string };
      const authUser = getAuthUser(request);
      const body = contactSchema.safeParse(request.body);
      if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

      try {
        const result = await app.carpoolService.contactOffer(
          authUser.sub,
          offerId,
          body.data.message
        );
        return reply.status(201).send(result);
      } catch (e) {
        if (e instanceof CarpoolError)
          return reply
            .status(e.code === 'NOT_FOUND' ? 404 : e.code === 'CONFLICT' ? 409 : 403)
            .send({ error: e.message });
        throw e;
      }
    }
  );
}
