import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { RegistrationError } from '../services/registration.js';

function handleRegistrationError(error: unknown, reply: FastifyReply): never {
  if (error instanceof RegistrationError) {
    const statusMap = {
      NOT_FOUND: 404,
      FORBIDDEN: 403,
      CONFLICT: 409,
      FULL: 409,
      INVALID: 400,
    } as const;
    reply.status(statusMap[error.code]).send({ error: error.message });
    throw error;
  }
  throw error;
}

const registerSchema = z.object({
  formAnswers: z.record(z.unknown()).optional(),
});

const updateSchema = z.object({
  status: z
    .enum(['PENDING_DOCUMENTS', 'PENDING_PAYMENT', 'CONFIRMED', 'WAITLISTED', 'CANCELLED'])
    .optional(),
  bibNumber: z.string().max(20).optional(),
  waveGroup: z.string().max(50).optional(),
  medicalDocUrl: z.string().url().optional(),
});

const confirmPaymentSchema = z.object({
  cmiOrderId: z.string().min(1),
}).strict();

export async function registrationRoutes(app: FastifyInstance) {
  const auth = { preHandler: [app.authenticate] };
  const svc = app.registrationService;

  // GET /events/me/registrations — liste les inscriptions de l'utilisateur courant
  app.get('/me/registrations', auth, async (req, reply) => {
    const userId = (req.user as { sub: string }).sub;
    try {
      const registrations = await svc.getUserRegistrations(userId);
      return reply.send({ registrations });
    } catch (e) {
      return handleRegistrationError(e, reply);
    }
  });

  // POST /events/:eventId/register
  app.post('/:eventId/register', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const body = registerSchema.parse(req.body);
    const userId = (req.user as { sub: string }).sub;

    try {
      const result = await svc.register(userId, eventId, body);

      if (result.registration.status === 'CONFIRMED') {
        Promise.all([
          app.prisma.user.findUnique({ where: { id: userId }, select: { email: true, firstName: true } }),
          app.prisma.event.findUnique({ where: { id: eventId }, select: { title: true, startAt: true, address: true } }),
        ])
          .then(([user, event]) => {
            if (!user || !event) return;
            const startAt = event.startAt.toLocaleString('fr-MA', {
              timeZone: 'Africa/Casablanca',
              dateStyle: 'full',
              timeStyle: 'short',
            });
            return app.emailService.send({
              to: user.email,
              subject: `Inscription confirmée — ${event.title}`,
              text: `Bonjour ${user.firstName ?? ''},\n\nTa place pour "${event.title}" le ${startAt} à ${event.address} est confirmée.\n\nL'équipe PulsePass`,
              html: `<div style="font-family: Montserrat, sans-serif; color: #d3e4fe; background: #031427; padding: 32px; max-width: 480px;"><h1 style="color: #c3f400;">PulsePass</h1><p>Bonjour ${user.firstName ?? ''},</p><p>Ta place pour <strong>${event.title}</strong> le <strong>${startAt}</strong> à ${event.address} est confirmée.</p></div>`,
            });
          })
          .catch(() => {});
      }

      return reply.status(201).send({ ...result, clientSecret: result.paymentUrl ?? null });
    } catch (e) {
      return handleRegistrationError(e, reply);
    }
  });

  // GET /events/:eventId/my-registration
  app.get('/:eventId/my-registration', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const userId = (req.user as { sub: string }).sub;

    try {
      return await svc.getMyRegistration(userId, eventId);
    } catch (e) {
      return handleRegistrationError(e, reply);
    }
  });

  // GET /events/:eventId/registrations  (organizer / admin)
  app.get('/:eventId/registrations', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const user = req.user as { sub: string; role: string };

    try {
      return await svc.listRegistrations(user.sub, eventId, user.role === 'ADMIN');
    } catch (e) {
      return handleRegistrationError(e, reply);
    }
  });

  // DELETE /events/:eventId/registrations/:regId
  app.delete('/:eventId/registrations/:regId', auth, async (req, reply) => {
    const { eventId, regId } = req.params as { eventId: string; regId: string };
    const user = req.user as { sub: string; role: string };

    try {
      const result = await svc.cancelRegistration(user.sub, regId, user.role === 'ADMIN');

      if (result?.promoted) {
        const { userId: promotedUserId, paymentUrl } = result.promoted;
        Promise.all([
          app.prisma.user.findUnique({ where: { id: promotedUserId }, select: { email: true, firstName: true } }),
          app.prisma.event.findUnique({ where: { id: eventId }, select: { title: true, startAt: true } }),
        ])
          .then(([promotedUser, event]) => {
            if (!promotedUser || !event) return;
            const startAt = event.startAt.toLocaleString('fr-MA', {
              timeZone: 'Africa/Casablanca',
              dateStyle: 'full',
              timeStyle: 'short',
            });
            const paymentLine = paymentUrl
              ? `\n\nComplète ton paiement ici : ${paymentUrl}`
              : '';
            return app.emailService.send({
              to: promotedUser.email,
              subject: `Place disponible — ${event.title}`,
              text: `Bonjour ${promotedUser.firstName ?? ''},\n\nUne place s'est libérée pour "${event.title}" le ${startAt}. Tu es maintenant sorti de la liste d'attente !${paymentLine}\n\nL'équipe PulsePass`,
              html: `<div style="font-family: Montserrat, sans-serif; color: #d3e4fe; background: #031427; padding: 32px; max-width: 480px;"><h1 style="color: #c3f400;">PulsePass</h1><p>Bonjour ${promotedUser.firstName ?? ''},</p><p>Une place s'est libérée pour <strong>${event.title}</strong> le <strong>${startAt}</strong>. Tu es maintenant sorti de la liste d'attente !</p>${paymentUrl ? `<a href="${paymentUrl}" style="display:inline-block;background:#c3f400;color:#001428;padding:14px 24px;border-radius:9999px;text-decoration:none;font-weight:700;margin:16px 0;">Finaliser le paiement</a>` : ''}</div>`,
            });
          })
          .catch(() => {});
      }

      return reply.status(204).send();
    } catch (e) {
      return handleRegistrationError(e, reply);
    }
  });

  // PATCH /events/:eventId/registrations/:regId  (organizer / admin)
  app.patch('/:eventId/registrations/:regId', auth, async (req, reply) => {
    const { regId } = req.params as { eventId: string; regId: string };
    const body = updateSchema.parse(req.body);
    const user = req.user as { sub: string; role: string };

    try {
      return await svc.updateRegistration(user.sub, regId, body, user.role === 'ADMIN');
    } catch (e) {
      return handleRegistrationError(e, reply);
    }
  });

  // POST /events/:eventId/registrations/:regId/confirm-payment
  app.post('/:eventId/registrations/:regId/confirm-payment', auth, async (req, reply) => {
    const { regId } = req.params as { eventId: string; regId: string };
    const { cmiOrderId } = confirmPaymentSchema.parse(req.body);
    const userId = (req.user as { sub: string }).sub;

    try {
      const reg = await svc.confirmPayment(userId, regId, cmiOrderId);
      return reply.status(200).send(reg);
    } catch (e) {
      return handleRegistrationError(e, reply);
    }
  });
}
