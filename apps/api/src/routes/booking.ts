import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { BookingError } from '../services/booking.js';

const createBookingSchema = z.object({
  slotId: z.string().uuid(),
});

const checkInSchema = z.object({
  payload: z.string().min(1),
  signature: z.string().min(1),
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

      // Non-blocking booking confirmation email
      app.prisma.user
        .findUnique({ where: { id: authUser.sub }, select: { email: true, firstName: true } })
        .then(user => {
          if (!user) return;
          const startAt = new Date(booking.slot.startAt).toLocaleString('fr-MA', {
            timeZone: 'Africa/Casablanca',
            dateStyle: 'full',
            timeStyle: 'short',
          });
          return app.emailService.send({
            to: user.email,
            subject: 'Réservation confirmée — PulsePass',
            text: `Bonjour ${user.firstName ?? ''},\n\nTa réservation pour "${booking.slot.activityType}" chez ${booking.slot.facility.name} le ${startAt} est confirmée.\n\nL'équipe PulsePass`,
            html: `<div style="font-family: Montserrat, sans-serif; color: #d3e4fe; background: #031427; padding: 32px; max-width: 480px;"><h1 style="color: #c3f400;">PulsePass</h1><p>Bonjour ${user.firstName ?? ''},</p><p>Ta réservation pour <strong>${booking.slot.activityType}</strong> chez <strong>${booking.slot.facility.name}</strong> le <strong>${startAt}</strong> est confirmée.</p><p style="font-size:12px;color:#7a9abf;">Pour accéder à ta séance, présente ton QR code dans l'app.</p></div>`,
          });
        })
        .catch(() => {});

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

  app.get('/:id/pass', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const { id } = request.params as { id: string };

    try {
      const pass = await app.bookingService.generateAccessPass(authUser.sub, id);
      return reply.send(pass);
    } catch (error) {
      if (error instanceof BookingError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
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
        const checkedIn = await app.bookingService.checkIn(result.data);

        let newBadges: Awaited<ReturnType<typeof app.badgeService.evaluateBadges>> = [];

        if (app.badgeQueue) {
          // Async path: enqueue badge evaluation, don't block the response
          await app.badgeQueue.add('evaluate', { userId: checkedIn.userId });
        } else {
          // Sync fallback (no Redis, e.g. test env)
          newBadges = await app.badgeService.evaluateBadges(checkedIn.userId);
          app.notificationService
            .sendBadgeNotifications(checkedIn.userId, newBadges)
            .catch(() => {});
        }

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
