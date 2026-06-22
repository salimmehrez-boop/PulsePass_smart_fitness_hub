import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createBookingService, type BookingService } from '../services/booking.js';

declare module 'fastify' {
  interface FastifyInstance {
    bookingService: BookingService;
  }
}

export const bookingPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('bookingService', createBookingService(app.prisma));
});
