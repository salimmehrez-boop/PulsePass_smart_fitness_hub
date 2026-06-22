import type { FastifyInstance, FastifyRequest } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { WalletError, CREDIT_PACKAGES } from '../services/wallet.js';
import crypto from 'crypto';

const purchaseSchema = z.object({
  packageId: z.string().min(1),
});

function constructWebhookEvent(
  stripe: NonNullable<FastifyInstance['stripe']>,
  payload: string | Buffer,
  signature: string,
  secret: string
) {
  return stripe.webhooks.constructEvent(payload, signature, secret);
}

export async function walletRoutes(app: FastifyInstance) {
  app.get('/', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const wallet = await app.walletService.getWallet(authUser.sub);
    return reply.send(wallet);
  });

  app.get('/packages', async (_request, reply) => {
    return reply.send(CREDIT_PACKAGES);
  });

  app.get('/transactions', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const transactions = await app.walletService.getTransactions(authUser.sub);
    return reply.send(transactions);
  });

  app.post('/purchase', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = purchaseSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    try {
      const purchase = await app.walletService.createPurchaseIntent(authUser.sub, result.data);
      return reply.send(purchase);
    } catch (error) {
      if (error instanceof WalletError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });

  app.post(
    '/webhook',
    {
      preParsing: async (request, _reply, payload, done) => {
        const chunks: Buffer[] = [];
        for await (const chunk of payload) {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        }
        (request as FastifyRequest & { rawBody: Buffer }).rawBody = Buffer.concat(chunks);
        done();
      },
    },
    async (request: FastifyRequest & { rawBody?: Buffer }, reply) => {
      const secret = process.env.STRIPE_WEBHOOK_SECRET;
      if (!secret) {
        return reply.status(500).send({ error: 'Webhook secret not configured' });
      }

      if (!app.stripe) {
        return reply.status(500).send({ error: 'Stripe not configured' });
      }

      const signature = request.headers['stripe-signature'];
      if (typeof signature !== 'string') {
        return reply.status(400).send({ error: 'Missing stripe-signature header' });
      }

      const payload = request.rawBody;
      if (!payload) {
        return reply.status(400).send({ error: 'Empty body' });
      }

      try {
        const event = constructWebhookEvent(app.stripe, payload, signature, secret);

        if (event.type === 'payment_intent.succeeded') {
          const paymentIntent = event.data.object;
          const userId = paymentIntent.metadata?.userId;
          const packageId = paymentIntent.metadata?.packageId;

          if (userId && packageId) {
            await app.walletService.fulfillPurchase(userId, packageId, paymentIntent.id);
          }
        }

        return reply.send({ received: true });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Webhook error';
        return reply.status(400).send({ error: message });
      }
    }
  );

  app.post('/simulate', { preHandler: [app.authenticate] }, async (request, reply) => {
    const authUser = getAuthUser(request);
    const result = purchaseSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    if (process.env.NODE_ENV === 'production') {
      return reply.status(403).send({ error: 'Simulation not allowed in production' });
    }

    try {
      await app.walletService.fulfillPurchase(
        authUser.sub,
        result.data.packageId,
        crypto.randomUUID()
      );
      const wallet = await app.walletService.getWallet(authUser.sub);
      return reply.send(wallet);
    } catch (error) {
      if (error instanceof WalletError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });
}
