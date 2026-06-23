import type { FastifyInstance } from 'fastify';
import { getAuthUser } from '../lib/auth.js';
import { StravaError } from '../services/strava.js';

interface StravaWebhookEvent {
  object_type: string;
  aspect_type: string;
  object_id: number;
  owner_id: number;
}

export async function stravaRoutes(app: FastifyInstance) {
  // GET /strava/status — check connection status
  app.get('/status', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const status = await app.stravaService.getStatus(authUser.sub);
    return reply.send(status);
  });

  // GET /strava/connect — redirect to Strava OAuth (browser flow)
  app.get('/connect', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const url = app.stravaService.getAuthUrl(authUser.sub);
    return reply.redirect(url);
  });

  // GET /strava/callback — OAuth callback from Strava
  app.get('/callback', async (request, reply) => {
    const { code, state, error } = request.query as {
      code?: string;
      state?: string;
      error?: string;
    };

    if (error || !code || !state) {
      return reply.status(400).send({ error: 'Autorisation Strava refusée.' });
    }

    try {
      await app.stravaService.handleCallback(code, state);
      // Redirect to app deep link after success
      const deepLink = process.env.STRAVA_DEEPLINK_SUCCESS ?? 'pulsepass://strava-connected';
      return reply.redirect(deepLink);
    } catch (e) {
      if (e instanceof StravaError) return reply.status(400).send({ error: e.message });
      throw e;
    }
  });

  // POST /strava/sync — manual activity sync
  app.post('/sync', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    try {
      const result = await app.stravaService.syncActivities(authUser.sub);
      return reply.send(result);
    } catch (e) {
      if (e instanceof StravaError) {
        return reply.status(e.code === 'NOT_CONNECTED' ? 400 : 502).send({ error: e.message });
      }
      throw e;
    }
  });

  // DELETE /strava/disconnect
  app.delete('/disconnect', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    try {
      await app.stravaService.disconnect(authUser.sub);
      return reply.status(204).send();
    } catch (e) {
      if (e instanceof StravaError) return reply.status(400).send({ error: e.message });
      throw e;
    }
  });

  // GET /strava/webhook — Strava webhook verification (hub challenge)
  app.get('/webhook', async (request, reply) => {
    const { 'hub.verify_token': token, 'hub.challenge': challenge } = request.query as {
      'hub.verify_token'?: string;
      'hub.challenge'?: string;
    };

    if (!token || !challenge) return reply.status(400).send({ error: 'Missing hub params.' });

    const result = app.stravaService.verifyWebhook(token, challenge);
    if (!result) return reply.status(403).send({ error: 'Invalid verify token.' });

    return reply.send({ 'hub.challenge': result });
  });

  // POST /strava/webhook — Strava push events
  app.post('/webhook', async (request, reply) => {
    const event = request.body as StravaWebhookEvent;

    // Respond 200 immediately per Strava requirement
    reply.status(200).send({});

    // Process asynchronously (fire-and-forget)
    app.stravaService
      .processWebhookEvent(event.object_type, event.aspect_type, event.object_id, event.owner_id)
      .catch(err => app.log.error({ err }, 'Strava webhook processing error'));
  });
}
