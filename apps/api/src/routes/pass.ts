import type { FastifyInstance, FastifyReply } from 'fastify';
import { z } from 'zod';
import { PassError } from '../services/pass.js';

function handlePassError(error: unknown, reply: FastifyReply): never {
  if (error instanceof PassError) {
    const statusMap = {
      NOT_FOUND: 404,
      FORBIDDEN: 403,
      INVALID: 400,
      EXPIRED: 400,
      ALREADY_CHECKED_IN: 200,
    } as const;
    reply.status(statusMap[error.code]).send({ error: error.message, code: error.code });
    throw error;
  }
  throw error;
}

const checkInSchema = z.object({ qrPayload: z.string().min(1) });

export async function passRoutes(app: FastifyInstance) {
  const auth = { preHandler: [app.authenticate] };

  // GET /events/:eventId/my-pass  — holder gets their pass
  app.get('/:eventId/my-pass', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const userId = (req.user as { sub: string }).sub;
    try {
      return await app.passService.generatePass(userId, eventId);
    } catch (e) {
      return handlePassError(e, reply);
    }
  });

  // POST /events/:eventId/check-in  — partner/admin scans QR
  app.post('/:eventId/check-in', auth, async (req, reply) => {
    const { eventId } = req.params as { eventId: string };
    const { qrPayload } = checkInSchema.parse(req.body);
    const user = req.user as { sub: string; role: string };

    // Organizer-or-admin guard: check that caller is organizer of this event or admin
    if (user.role !== 'ADMIN') {
      const event = await app.prisma.event.findUnique({
        where: { id: eventId },
        select: { organizerId: true },
      });
      if (!event) return reply.status(404).send({ error: 'Événement introuvable.' });
      if (event.organizerId !== user.sub) {
        return reply.status(403).send({ error: 'Accès refusé.' });
      }
    }

    try {
      return await app.passService.checkIn(qrPayload, user.sub, eventId);
    } catch (e) {
      return handlePassError(e, reply);
    }
  });
}
