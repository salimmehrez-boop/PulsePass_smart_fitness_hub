import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { BookingError } from '../services/booking.js';

const createBookingSchema = z.object({
  slotId: z.string().uuid(),
});

const checkInSchema = z.object({
  qrToken: z.string().min(1),
});

export async function bookingRoutes(app: FastifyInstance) {
  app.post('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = createBookingSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const booking = await app.bookingService.createBooking(authUser.sub, result.data);
      return reply.status(201).send(booking);
    } catch (error) {
      if (error instanceof BookingError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const bookings = await app.bookingService.listBookings(authUser.sub);
    return reply.send(bookings);
  });

  app.patch('/:id/cancel', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };

    try {
      const result = await app.bookingService.cancelBooking(authUser.sub, id);
      return reply.send(result);
    } catch (error) {
      if (error instanceof BookingError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.post(
    '/check-in',
    { preHandler: [app.authenticate, app.authorize(['PARTNER', 'ADMIN'])] },
    async (request, reply) => {
      const result = checkInSchema.safeParse(request.body);

      if (!result.success) {
        return reply.status(400).send({ error: result.error.flatten() });
      }

      try {
        const checkedIn = await app.bookingService.checkIn(result.data.qrToken);
        const newBadges = await app.badgeService.evaluateBadges(checkedIn.userId);
        app.notificationService
          .sendBadgeNotifications(checkedIn.userId, newBadges)
          .catch(() => {});
        return reply.send({ ...checkedIn, newBadges });
      } catch (error) {
        if (error instanceof BookingError) {
          return reply.status(400).send({ error: error.message });
        }
        throw error;
      }
    }
  );
}
