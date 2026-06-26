import fp from 'fastify-plugin';
import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify';
import { createAuthService, type AuthService } from '../services/auth.js';
import {
  createEmailVerificationService,
  type EmailVerificationService,
} from '../services/emailVerification.js';
import { createEmailService, type EmailService } from '../services/email.js';
import {
  createPasswordResetService,
  type PasswordResetService,
} from '../services/passwordReset.js';

declare module 'fastify' {
  interface FastifyInstance {
    authService: AuthService;
    emailVerificationService: EmailVerificationService;
    passwordResetService: PasswordResetService;
    emailService: EmailService;
    authenticate: (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
    authorize: (
      allowedRoles: string[]
    ) => (request: FastifyRequest, reply: FastifyReply) => Promise<void>;
  }
}

export const authPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('authenticate', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const decoded = await request.jwtVerify<{ sub: string; email: string; role: string }>();
      request.user = decoded;
    } catch {
      reply.status(401).send({ error: 'Unauthorized' });
    }
  });

  app.decorate(
    'authorize',
    (allowedRoles: string[]) => async (request: FastifyRequest, reply: FastifyReply) => {
      // Skip JWT verify if authenticate already ran
      if (!request.user) {
        try {
          const decoded = await request.jwtVerify<{ sub: string; email: string; role: string }>();
          request.user = decoded;
        } catch {
          return reply.status(401).send({ error: 'Unauthorized' });
        }
      }

      const user = request.user as { role: string };
      if (!allowedRoles.includes(user.role)) {
        return reply.status(403).send({ error: 'Forbidden' });
      }
    }
  );

  const emailService = createEmailService();
  const appUrl = process.env.APP_URL ?? 'http://localhost:3000';
  const emailVerificationService = createEmailVerificationService(app.prisma, emailService, appUrl);
  const passwordResetService = createPasswordResetService(app.prisma, emailService, appUrl);

  app.decorate('authService', createAuthService(app, app.prisma, emailVerificationService, app.redis));
  app.decorate('emailVerificationService', emailVerificationService);
  app.decorate('passwordResetService', passwordResetService);
  app.decorate('emailService', emailService);
});
