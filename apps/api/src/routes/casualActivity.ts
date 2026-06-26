import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { CasualActivityError } from '../services/casualActivity.js';

const activityTypeSchema = z.enum([
  'YOGA', 'PADEL', 'SWIMMING', 'CROSSFIT', 'RUNNING', 'PILATES',
  'MUSCULATION', 'BOXING', 'DANCE', 'TRIATHLON', 'CYCLING', 'HIKING',
  'TENNIS', 'FOOTBALL', 'BASKETBALL', 'VOLLEYBALL', 'FISHING', 'OTHER',
]);

const visibilitySchema = z.enum(['PRIVATE', 'FRIENDS', 'PUBLIC']);

const createSchema = z.object({
  activityType: activityTypeSchema.optional(),
  customActivityLabel: z.string().max(60).optional(),
  title: z.string().min(3).max(120),
  description: z.string().max(2000).optional(),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().optional(),
  address: z.string().max(300).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  maxParticipants: z.number().int().min(2).max(1000).optional(),
  visibility: visibilitySchema.optional(),
  coverPhotoUrl: z.string().url().optional(),
});

const updateSchema = z.object({
  title: z.string().min(3).max(120).optional(),
  description: z.string().max(2000).optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  maxParticipants: z.number().int().min(2).max(1000).optional().nullable(),
  visibility: visibilitySchema.optional(),
  coverPhotoUrl: z.string().url().optional().nullable(),
});

const inviteSchema = z.object({
  userIds: z.array(z.string().uuid()).min(1).max(50),
});

const respondSchema = z.object({
  accept: z.boolean(),
});

const cancelSchema = z.object({
  reason: z.string().max(500).optional(),
});

const listQuerySchema = z.object({
  activityType: activityTypeSchema.optional(),
  status: z.enum(['OPEN', 'FULL', 'CANCELLED', 'COMPLETED']).optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().positive().max(200).optional(),
  startFrom: z.string().datetime().optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

function handleError(e: unknown, reply: ReturnType<typeof Object.create>) {
  if (e instanceof CasualActivityError) {
    const statusMap = { NOT_FOUND: 404, FORBIDDEN: 403, CONFLICT: 409, INVALID: 400 } as const;
    return reply.status(statusMap[e.code]).send({ error: e.message });
  }
  throw e;
}

export async function casualActivityRoutes(app: FastifyInstance) {
  const auth = { preHandler: [app.authenticate] };

  // POST /activities — créer une activité
  app.post('/', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const body = createSchema.safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const activity = await app.casualActivityService.create(authUser.sub, body.data);
      return reply.status(201).send(activity);
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // GET /activities — liste publique + buddies + mes activités
  app.get('/', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const q = listQuerySchema.safeParse(req.query);
    if (!q.success) return reply.status(400).send({ error: q.error.flatten() });

    const activities = await app.casualActivityService.list({
      userId: authUser.sub,
      ...q.data,
    });
    return reply.send({ activities });
  });

  // GET /activities/mine — mes activités (organisées + participant)
  app.get('/mine', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const activities = await app.casualActivityService.listMine(authUser.sub);
    return reply.send({ activities });
  });

  // GET /activities/:id — détail
  app.get('/:id', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };

    try {
      const activity = await app.casualActivityService.findById(id, authUser.sub);
      return reply.send(activity);
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // PATCH /activities/:id — modifier
  app.patch('/:id', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };
    const body = updateSchema.safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const activity = await app.casualActivityService.update(authUser.sub, id, body.data);
      return reply.send(activity);
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // POST /activities/:id/invite — inviter des buddies
  app.post('/:id/invite', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };
    const body = inviteSchema.safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const result = await app.casualActivityService.invite(authUser.sub, id, body.data.userIds);
      return reply.send(result);
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // POST /activities/:id/respond — répondre à une invitation (J'y vais / Je ne peux pas)
  app.post('/:id/respond', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };
    const body = respondSchema.safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const participant = await app.casualActivityService.respond(
        authUser.sub,
        id,
        body.data.accept
      );
      return reply.send(participant);
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // POST /activities/:id/join — rejoindre une activité publique ou FRIENDS
  app.post('/:id/join', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };

    try {
      const participant = await app.casualActivityService.join(authUser.sub, id);
      return reply.status(201).send(participant);
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // PATCH /activities/:id/participants/:participantId — approuver ou retirer un participant
  app.patch('/:id/participants/:participantId', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id, participantId } = req.params as { id: string; participantId: string };
    const actionSchema = z.object({
      action: z.enum(['approve', 'remove']),
      userId: z.string().uuid().optional(),
    });
    const body = actionSchema.safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      if (body.data.action === 'approve') {
        const result = await app.casualActivityService.approve(authUser.sub, id, participantId);
        return reply.send(result);
      } else {
        if (!body.data.userId) return reply.status(400).send({ error: 'userId requis pour retirer.' });
        await app.casualActivityService.removeParticipant(authUser.sub, id, body.data.userId);
        return reply.status(204).send();
      }
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // DELETE /activities/:id — annuler
  app.delete('/:id', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };
    const body = cancelSchema.safeParse(req.body ?? {});
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      // Fetch participant emails before cancellation for email notifications
      const activityWithParticipants = await app.prisma.casualActivity.findUnique({
        where: { id },
        include: {
          participants: {
            where: { status: { in: ['ACCEPTED', 'JOINED'] }, userId: { not: authUser.sub } },
            include: { user: { select: { email: true, firstName: true } } },
          },
        },
      });

      await app.casualActivityService.cancel(authUser.sub, id, body.data.reason);

      if (activityWithParticipants) {
        const reason = body.data.reason;
        const activityTitle = activityWithParticipants.title;
        const dateStr = activityWithParticipants.startAt.toLocaleDateString('fr-FR', {
          weekday: 'long', day: 'numeric', month: 'long',
        });
        for (const p of activityWithParticipants.participants) {
          const firstName = p.user.firstName ?? 'Participant';
          const bodyText = reason
            ? `L'activité "${activityTitle}" prévue le ${dateStr} a été annulée.\n\nRaison : ${reason}`
            : `L'activité "${activityTitle}" prévue le ${dateStr} a été annulée.`;
          app.emailService.send({
            to: p.user.email,
            subject: `Activité annulée : ${activityTitle}`,
            text: `Bonjour ${firstName},\n\n${bodyText}\n\nÀ bientôt sur PulsePass !`,
            html: `<p>Bonjour ${firstName},</p><p>${bodyText.replace(/\n/g, '<br>')}</p><p>À bientôt sur PulsePass !</p>`,
          }).catch(() => {});
        }
      }

      return reply.status(204).send();
    } catch (e) {
      return handleError(e, reply);
    }
  });

  // POST /activities/:id/complete — marquer comme terminée (organisateur)
  app.post('/:id/complete', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };

    try {
      const activity = await app.casualActivityService.findById(id, authUser.sub);
      if (activity.organizerId !== authUser.sub) {
        return reply.status(403).send({ error: 'Accès refusé.' });
      }
      await app.casualActivityService.complete(id);
      return reply.status(204).send();
    } catch (e) {
      return handleError(e, reply);
    }
  });
}
