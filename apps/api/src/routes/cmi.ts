import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import {
  cancelPaymentOrder,
  confirmPaymentRefund,
  PaymentOrderError,
  processCmiCallback,
  requestPaymentRefund,
} from '../services/paymentOrder.js';

const reasonSchema = z.object({ reason: z.string().trim().min(3).max(500) }).strict();
const refundConfirmationSchema = z.object({
  providerReference: z.string().trim().min(3).max(200),
}).strict();

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildAutoSubmitHtml(gatewayUrl: string, fields: Record<string, string>): string {
  const inputs = Object.entries(fields)
    .map(([k, v]) => `<input type="hidden" name="${escapeHtml(k)}" value="${escapeHtml(v)}">`)
    .join('\n    ');

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Redirection vers le paiement CMI...</title>
  <style>body{font-family:sans-serif;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f0f0f;color:#fff}</style>
</head>
<body>
  <p>Redirection vers le paiement sécurisé CMI...</p>
  <form id="cmi-form" method="POST" action="${escapeHtml(gatewayUrl)}">
    ${inputs}
  </form>
  <script>document.getElementById('cmi-form').submit();</script>
</body>
</html>`;
}

export async function cmiRoutes(app: FastifyInstance) {
  // GET /cmi/pay/:orderId — auto-submit form to CMI gateway
  app.get('/pay/:orderId', async (request, reply) => {
    const { orderId } = request.params as { orderId: string };

    const order = await app.prisma.paymentOrder.findUnique({ where: { orderId } });
    if (!order || order.status !== 'PENDING') {
      return reply.status(404).send({ error: 'Commande active introuvable.' });
    }

    const baseUrl = process.env.CMI_BASE_URL ?? 'http://localhost:3000';
    const fields = app.cmiService.buildFormFields({
      orderId,
      amountCentimes: order.amountCentimes,
      okUrl: `${baseUrl}/cmi/ok`,
      failUrl: `${baseUrl}/cmi/fail`,
      callbackUrl: `${baseUrl}/cmi/callback`,
    });

    reply.header('Content-Type', 'text/html; charset=UTF-8');
    return reply.send(buildAutoSubmitHtml(app.cmiService.getGatewayUrl(), fields as unknown as Record<string, string>));
  });

  // POST /cmi/callback — CMI server-side callback
  app.post('/callback', async (request, reply) => {
    const body = request.body as Record<string, string>;

    if (!app.cmiService.verifyCallback(body)) {
      app.log.warn({ oid: body.oid }, 'CMI callback HMAC verification failed');
      return reply.status(400).send('INVALID');
    }

    try {
      const result = await processCmiCallback(app.prisma, body);
      app.log.info({ oid: body.oid, result }, 'CMI callback processed');
    } catch (error) {
      if (error instanceof PaymentOrderError) {
        app.log.warn({ oid: body.oid, code: error.code }, 'CMI callback rejected');
        return reply.status(400).send('INVALID');
      }
      throw error;
    }

    // CMI requires this exact response to mark the transaction as POST-AUTH
    reply.header('Content-Type', 'text/plain');
    return reply.send('ACTION=POSTAUTH');
  });

  app.post(
    '/orders/:orderId/cancel',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const auth = getAuthUser(request);
      const parsed = reasonSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
      try {
        return reply.send(
          await cancelPaymentOrder(
            app.prisma,
            (request.params as { orderId: string }).orderId,
            { userId: auth.sub, isAdmin: auth.role === 'ADMIN' },
            parsed.data.reason
          )
        );
      } catch (error) {
        if (error instanceof PaymentOrderError) {
          const status = error.code === 'NOT_FOUND' ? 404 : error.code === 'FORBIDDEN' ? 403 : 409;
          return reply.status(status).send({ error: error.message });
        }
        throw error;
      }
    }
  );

  app.get(
    '/orders/:orderId',
    { preHandler: [app.authenticate] },
    async (request, reply) => {
      const auth = getAuthUser(request);
      const order = await app.prisma.paymentOrder.findUnique({
        where: { orderId: (request.params as { orderId: string }).orderId },
        select: {
          orderId: true,
          userId: true,
          type: true,
          status: true,
          amountCentimes: true,
          currencyCode: true,
          paidAt: true,
          cancelledAt: true,
          refundRequestedAt: true,
          refundedAt: true,
        },
      });
      if (!order) return reply.status(404).send({ error: 'Commande introuvable.' });
      if (auth.role !== 'ADMIN' && order.userId !== auth.sub) {
        return reply.status(403).send({ error: 'Accès refusé.' });
      }
      const { userId: _, ...safeOrder } = order;
      return reply.send(safeOrder);
    }
  );

  app.post(
    '/orders/:orderId/refund-request',
    { preHandler: [app.authenticate, app.authorize(['ADMIN'])] },
    async (request, reply) => {
      const parsed = reasonSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
      try {
        return reply.send(
          await requestPaymentRefund(
            app.prisma,
            (request.params as { orderId: string }).orderId,
            parsed.data.reason
          )
        );
      } catch (error) {
        if (error instanceof PaymentOrderError) {
          return reply.status(409).send({ error: error.message });
        }
        throw error;
      }
    }
  );

  // Confirmation manuelle après remboursement réellement exécuté dans le back-office CMI.
  app.post(
    '/orders/:orderId/refund-confirm',
    { preHandler: [app.authenticate, app.authorize(['ADMIN'])] },
    async (request, reply) => {
      const parsed = refundConfirmationSchema.safeParse(request.body);
      if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
      try {
        return reply.send(
          await confirmPaymentRefund(
            app.prisma,
            (request.params as { orderId: string }).orderId,
            parsed.data.providerReference
          )
        );
      } catch (error) {
        if (error instanceof PaymentOrderError) {
          return reply.status(409).send({ error: error.message });
        }
        throw error;
      }
    }
  );

  // GET /cmi/ok — success redirect (user-facing)
  app.get('/ok', async (_request, reply) => {
    reply.header('Content-Type', 'text/html; charset=UTF-8');
    return reply.send(`<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Paiement réussi</title>
<style>body{font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f0f0f;color:#fff}</style>
</head>
<body>
  <h1>✅ Paiement réussi</h1>
  <p>Votre paiement a été accepté. Vous pouvez retourner sur l'application.</p>
</body>
</html>`);
  });

  // GET /cmi/fail — failure redirect (user-facing)
  app.get('/fail', async (_request, reply) => {
    reply.header('Content-Type', 'text/html; charset=UTF-8');
    return reply.send(`<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"><title>Paiement refusé</title>
<style>body{font-family:sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;height:100vh;margin:0;background:#0f0f0f;color:#fff}</style>
</head>
<body>
  <h1>❌ Paiement refusé</h1>
  <p>Votre paiement n'a pas pu être traité. Veuillez réessayer ou contacter le support.</p>
</body>
</html>`);
  });
}
