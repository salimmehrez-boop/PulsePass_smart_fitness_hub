import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { BuddyConnectionError } from '../services/buddyConnection.js';

const sendRequestSchema = z.object({
  addresseeId: z.string().uuid(),
  message: z.string().max(280).optional(),
});

const respondSchema = z.object({
  accept: z.boolean(),
});

export async function buddyConnectionRoutes(app: FastifyInstance) {
  const auth = { preHandler: [app.authenticate] };

  // POST /buddy-connections — envoyer une demande
  app.post('/', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const body = sendRequestSchema.safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const conn = await app.buddyConnectionService.sendRequest(
        authUser.sub,
        body.data.addresseeId,
        body.data.message
      );
      return reply.status(201).send(conn);
    } catch (e) {
      if (e instanceof BuddyConnectionError) {
        const status = e.code === 'NOT_FOUND' ? 404 : e.code === 'FORBIDDEN' ? 403 : 409;
        return reply.status(status).send({ error: e.message });
      }
      throw e;
    }
  });

  // GET /buddy-connections — liste mes buddies (ACCEPTED)
  app.get('/', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const buddies = await app.buddyConnectionService.listBuddies(authUser.sub);
    return reply.send({ buddies });
  });

  // GET /buddy-connections/requests — demandes reçues
  app.get('/requests', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const requests = await app.buddyConnectionService.listRequests(authUser.sub);
    return reply.send({ requests });
  });

  // GET /buddy-connections/status/:userId — statut entre moi et un utilisateur
  app.get('/status/:userId', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { userId } = req.params as { userId: string };
    const status = await app.buddyConnectionService.getStatus(authUser.sub, userId);
    return reply.send(status);
  });

  // PATCH /buddy-connections/:id — accepter ou décliner
  app.patch('/:id', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };
    const body = respondSchema.safeParse(req.body);
    if (!body.success) return reply.status(400).send({ error: body.error.flatten() });

    try {
      const conn = await app.buddyConnectionService.respond(authUser.sub, id, body.data.accept);
      return reply.send(conn);
    } catch (e) {
      if (e instanceof BuddyConnectionError) {
        const status = e.code === 'NOT_FOUND' ? 404 : e.code === 'FORBIDDEN' ? 403 : 409;
        return reply.status(status).send({ error: e.message });
      }
      throw e;
    }
  });

  // DELETE /buddy-connections/:id — retirer un buddy
  app.delete('/:id', auth, async (req, reply) => {
    const authUser = getAuthUser(req);
    const { id } = req.params as { id: string };

    try {
      await app.buddyConnectionService.remove(authUser.sub, id);
      return reply.status(204).send();
    } catch (e) {
      if (e instanceof BuddyConnectionError) {
        const status = e.code === 'NOT_FOUND' ? 404 : 403;
        return reply.status(status).send({ error: e.message });
      }
      throw e;
    }
  });
}
