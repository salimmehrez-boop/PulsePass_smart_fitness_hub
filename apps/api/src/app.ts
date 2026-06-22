import fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { prismaPlugin } from './plugins/prisma.js';
import { authPlugin } from './plugins/auth.js';
import { fitnessProfilePlugin } from './plugins/fitnessProfile.js';
import { walletPlugin } from './plugins/wallet.js';
import { facilityPlugin } from './plugins/facility.js';
import { bookingPlugin } from './plugins/booking.js';
import { badgePlugin } from './plugins/badge.js';
import { notificationPlugin } from './plugins/notification.js';
import { buddyPlugin } from './plugins/buddy.js';
import { messagePlugin } from './plugins/message.js';
import { healthRoutes } from './routes/health.js';
import { authRoutes } from './routes/auth.js';
import { userRoutes } from './routes/users.js';
import { fitnessProfileRoutes } from './routes/fitnessProfile.js';
import { walletRoutes } from './routes/wallet.js';
import { facilityRoutes } from './routes/facility.js';
import { bookingRoutes } from './routes/booking.js';
import { badgeRoutes } from './routes/badge.js';
import { buddyRoutes } from './routes/buddy.js';
import { messageRoutes } from './routes/message.js';
import { adminRoutes } from './routes/admin.js';

export async function buildApp() {
  const app = fastify({
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });

  await app.register(jwt, {
    secret: process.env.JWT_SECRET ?? 'change-me-in-production',
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: 'PulsePass API',
        description: 'API documentation for PulsePass',
        version: '0.1.0',
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: '/documentation',
  });

  await app.register(prismaPlugin);
  await app.register(authPlugin);
  await app.register(fitnessProfilePlugin);
  await app.register(walletPlugin);
  await app.register(facilityPlugin);
  await app.register(bookingPlugin);
  await app.register(badgePlugin);
  await app.register(notificationPlugin);
  await app.register(buddyPlugin);
  await app.register(messagePlugin);

  app.setErrorHandler((error, _request, reply) => {
    const err = error as Error & { statusCode?: number; code?: string };
    app.log.error(err);
    reply.status(err.statusCode ?? 500).send({
      error: err.message,
      code: err.code,
    });
  });

  await app.register(healthRoutes, { prefix: '/health' });
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(userRoutes, { prefix: '/users' });
  await app.register(fitnessProfileRoutes, { prefix: '/fitness-profile' });
  await app.register(walletRoutes, { prefix: '/wallet' });
  await app.register(facilityRoutes, { prefix: '/facilities' });
  await app.register(bookingRoutes, { prefix: '/bookings' });
  await app.register(badgeRoutes, { prefix: '/badges' });
  await app.register(buddyRoutes, { prefix: '/buddy-sessions' });
  await app.register(messageRoutes, { prefix: '/messages' });
  await app.register(adminRoutes, { prefix: '/admin' });

  return app;
}
