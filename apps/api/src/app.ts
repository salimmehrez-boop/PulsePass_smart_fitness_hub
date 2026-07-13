import fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { Redis } from 'ioredis';
import { prismaPlugin } from './plugins/prisma.js';

declare module 'fastify' {
  interface FastifyInstance {
    redis?: Redis;
  }
}

import { loadJwtKeys } from './lib/jwtKeys.js';
import { authPlugin } from './plugins/auth.js';
import { fitnessProfilePlugin } from './plugins/fitnessProfile.js';
import { wearablePlugin } from './plugins/wearable.js';
import { walletPlugin } from './plugins/wallet.js';
import { facilityPlugin } from './plugins/facility.js';
import { bookingPlugin } from './plugins/booking.js';
import { badgePlugin } from './plugins/badge.js';
import { notificationPlugin } from './plugins/notification.js';
import { buddyPlugin } from './plugins/buddy.js';
import { messagePlugin } from './plugins/message.js';
import { partnerPlugin } from './plugins/partner.js';
import { brandPlugin } from './plugins/brand.js';
import { eventPlugin } from './plugins/event.js';
import { registrationPlugin } from './plugins/registration.js';
import { passPlugin } from './plugins/pass.js';
import { chatPlugin } from './plugins/chat.js';
import { moderationPlugin } from './plugins/moderation.js';
import { queuePlugin } from './plugins/queue.js';
import { wallPlugin } from './plugins/wall.js';
import { carpoolPlugin } from './plugins/carpool.js';
import { stravaPlugin } from './plugins/strava.js';
import { tournamentPlugin } from './plugins/tournament.js';
import { trainingPackPlugin } from './plugins/trainingPack.js';
import { cmiPlugin } from './plugins/cmi.js';
import { buddyConnectionPlugin } from './plugins/buddyConnection.js';
import { casualActivityPlugin } from './plugins/casualActivity.js';
import { organizationPlugin } from './plugins/organization.js';
import settlementPlugin from './plugins/settlement.js';
import { healthRoutes } from './routes/health.js';
import { authRoutes } from './routes/auth.js';
import { oauthRoutes } from './routes/oauth.js';
import { userRoutes } from './routes/users.js';
import { fitnessProfileRoutes } from './routes/fitnessProfile.js';
import { wearableRoutes } from './routes/wearable.js';
import { walletRoutes } from './routes/wallet.js';
import { facilityRoutes } from './routes/facility.js';
import { bookingRoutes } from './routes/booking.js';
import { badgeRoutes } from './routes/badge.js';
import { buddyRoutes } from './routes/buddy.js';
import { messageRoutes } from './routes/message.js';
import { partnerRoutes } from './routes/partner.js';
import { brandRoutes } from './routes/brand.js';
import { eventRoutes } from './routes/event.js';
import { registrationRoutes } from './routes/registration.js';
import { passRoutes } from './routes/pass.js';
import { adminRoutes } from './routes/admin.js';
import { moderationRoutes } from './routes/moderation.js';
import { wallRoutes } from './routes/wall.js';
import { carpoolRoutes } from './routes/carpool.js';
import { stravaRoutes } from './routes/strava.js';
import { tournamentRoutes } from './routes/tournament.js';
import { trainingPackRoutes } from './routes/trainingPack.js';
import { cmiRoutes } from './routes/cmi.js';
import { notificationRoutes } from './routes/notification.js';
import { buddyConnectionRoutes } from './routes/buddyConnection.js';
import { casualActivityRoutes } from './routes/casualActivity.js';
import { organizationRoutes } from './routes/organization.js';

export async function buildApp() {
  const app = fastify({
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
    },
  });

  const allowedOrigin =
    process.env.NODE_ENV === 'production' ? (process.env.APP_URL ?? false) : true;

  await app.register(cors, {
    origin: allowedOrigin,
    credentials: true,
  });

  const jwtKeys = loadJwtKeys();

  await app.register(jwt, {
    secret: {
      private: jwtKeys.privateKey,
      public: jwtKeys.publicKey,
    },
    sign: {
      algorithm: 'RS256',
      expiresIn: '15m',
    },
    verify: {
      algorithms: ['RS256'],
    },
  });

  let redisClient: Redis | undefined;
  if (process.env.NODE_ENV !== 'test') {
    redisClient = process.env.REDIS_URL ? new Redis(process.env.REDIS_URL) : undefined;

    await app.register(rateLimit, {
      max: 100,
      timeWindow: '1 minute',
      redis: redisClient,
      keyGenerator: req => (req.headers['x-forwarded-for'] as string) ?? req.ip,
      skipOnError: true,
    });
  }

  app.decorate('redis', redisClient);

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
  await app.register(organizationPlugin);
  await app.register(authPlugin);
  await app.register(cmiPlugin);
  await app.register(fitnessProfilePlugin);
  await app.register(wearablePlugin);
  await app.register(walletPlugin);
  await app.register(facilityPlugin);
  await app.register(bookingPlugin);
  await app.register(settlementPlugin);
  await app.register(badgePlugin);
  await app.register(notificationPlugin);
  await app.register(buddyPlugin);
  await app.register(messagePlugin);
  await app.register(partnerPlugin);
  await app.register(brandPlugin);
  await app.register(eventPlugin);
  await app.register(registrationPlugin);
  await app.register(passPlugin);
  await app.register(moderationPlugin);
  await app.register(queuePlugin);
  await app.register(chatPlugin);
  await app.register(wallPlugin);
  await app.register(carpoolPlugin);
  await app.register(stravaPlugin);
  await app.register(tournamentPlugin);
  await app.register(trainingPackPlugin);
  await app.register(buddyConnectionPlugin);
  await app.register(casualActivityPlugin);

  app.setErrorHandler((error, _request, reply) => {
    const err = error as Error & { statusCode?: number; code?: string };
    app.log.error(err);
    const statusCode = err.statusCode ?? 500;
    const isInternalError = statusCode >= 500;
    reply.status(statusCode).send({
      error:
        isInternalError && process.env.NODE_ENV === 'production'
          ? 'Internal Server Error'
          : err.message,
      code: err.code,
    });
  });

  await app.register(healthRoutes, { prefix: '/health' });
  await app.register(authRoutes, { prefix: '/auth' });
  await app.register(oauthRoutes, { prefix: '/auth/oauth' });
  await app.register(userRoutes, { prefix: '/users' });
  await app.register(fitnessProfileRoutes, { prefix: '/fitness-profile' });
  await app.register(wearableRoutes, { prefix: '/wearables' });
  await app.register(walletRoutes, { prefix: '/wallet' });
  await app.register(facilityRoutes, { prefix: '/facilities' });
  await app.register(bookingRoutes, { prefix: '/bookings' });
  await app.register(badgeRoutes, { prefix: '/badges' });
  await app.register(buddyRoutes, { prefix: '/buddy-sessions' });
  await app.register(messageRoutes, { prefix: '/messages' });
  await app.register(partnerRoutes, { prefix: '/partner' });
  await app.register(brandRoutes, { prefix: '/brands' });
  await app.register(adminRoutes, { prefix: '/admin' });
  await app.register(eventRoutes, { prefix: '/events' });
  await app.register(registrationRoutes, { prefix: '/events' });
  await app.register(passRoutes, { prefix: '/events' });
  await app.register(moderationRoutes, { prefix: '/users' });
  await app.register(wallRoutes, { prefix: '/events' });
  await app.register(carpoolRoutes, { prefix: '/events' });
  await app.register(stravaRoutes, { prefix: '/strava' });
  await app.register(tournamentRoutes, { prefix: '/tournaments' });
  await app.register(trainingPackRoutes, { prefix: '/events' });
  await app.register(cmiRoutes, { prefix: '/cmi' });
  await app.register(notificationRoutes, { prefix: '/notifications' });
  await app.register(buddyConnectionRoutes, { prefix: '/buddy-connections' });
  await app.register(casualActivityRoutes, { prefix: '/activities' });
  await app.register(organizationRoutes, { prefix: '/organizations' });

  return app;
}
