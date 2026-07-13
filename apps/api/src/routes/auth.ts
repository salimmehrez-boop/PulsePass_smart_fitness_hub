import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  invitationToken: z.string().min(32).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1),
});

const tokenSchema = z.object({
  refreshToken: z.string().min(1),
});

const verifyEmailSchema = z.object({
  token: z.string().min(1),
});

const isTest = process.env.NODE_ENV === 'test';

function strictRateLimit(app: FastifyInstance) {
  return isTest
    ? undefined
    : app.rateLimit({
        max: 10,
        timeWindow: '1 minute',
      });
}

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', { preHandler: strictRateLimit(app) }, async (request, reply) => {
    const result = registerSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const tokens = await app.authService.register(result.data);
      return reply.status(201).send(tokens);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Registration failed';
      const status = message.includes('invitation') || message.includes('entreprise') ? 403 : 409;
      return reply.status(status).send({ error: message });
    }
  });

  app.post('/login', { preHandler: strictRateLimit(app) }, async (request, reply) => {
    const result = loginSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const tokens = await app.authService.login(result.data, {
        userAgent: request.headers['user-agent'],
        ipAddress: request.ip,
      });
      return reply.status(200).send(tokens);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      const statusCode = message.includes('locked') ? 429 : 401;
      return reply.status(statusCode).send({ error: message });
    }
  });

  app.post('/refresh', async (request, reply) => {
    const result = refreshSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const tokens = await app.authService.refresh(result.data.refreshToken);
      return reply.status(200).send(tokens);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Token refresh failed';
      return reply.status(401).send({ error: message });
    }
  });

  app.post('/logout', async (request, reply) => {
    const result = tokenSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    await app.authService.logout(result.data.refreshToken);
    return reply.status(204).send();
  });

  app.post('/logout-all', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    await app.authService.logoutAll(authUser.sub);
    return reply.status(204).send();
  });

  app.get('/verify-email', async (request, reply) => {
    const result = verifyEmailSchema.safeParse(request.query);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const { success, message } = await app.emailVerificationService.verifyEmail(result.data.token);
    return reply.status(success ? 200 : 400).send({ success, message });
  });

  const resendVerificationSchema = z.object({
    force: z.boolean().optional(),
  });

  app.post('/resend-verification', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = resendVerificationSchema.safeParse(request.body);
    const force = result.success ? result.data.force : false;

    const { success, message } = await app.emailVerificationService.requestVerification(
      authUser.sub,
      force
    );
    return reply.status(success ? 200 : 429).send({ success, message });
  });

  const forgotPasswordSchema = z.object({
    email: z.string().email(),
  });

  app.post('/forgot-password', { preHandler: strictRateLimit(app) }, async (request, reply) => {
    const result = forgotPasswordSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const { success, message } = await app.passwordResetService.requestReset(result.data.email);
    return reply.status(success ? 200 : 500).send({ success, message });
  });

  const resetPasswordSchema = z.object({
    token: z.string().min(1),
    password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  });

  app.post('/reset-password', { preHandler: strictRateLimit(app) }, async (request, reply) => {
    const result = resetPasswordSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    const { success, message } = await app.passwordResetService.resetPassword(
      result.data.token,
      result.data.password
    );
    return reply.status(success ? 200 : 400).send({ success, message });
  });
}
