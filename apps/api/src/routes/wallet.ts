import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { WalletError, CREDIT_PACKAGES } from '../services/wallet.js';
import crypto from 'crypto';

const purchaseSchema = z.object({
  packageId: z.string().min(1),
});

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
      const pkg = CREDIT_PACKAGES.find(p => p.id === result.data.packageId);
      if (!pkg) {
        return reply.status(400).send({ error: 'Forfait inconnu.' });
      }
      const totalCredits = pkg.credits + pkg.bonusCredits;
      const wallet = await app.prisma.wallet.upsert({
        where: { userId: authUser.sub },
        create: { userId: authUser.sub, balance: totalCredits },
        update: { balance: { increment: totalCredits } },
      });
      await app.prisma.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'PURCHASE',
          amount: totalCredits,
          currency: pkg.currency.toUpperCase(),
          cmiOrderId: crypto.randomUUID(),
        },
      });
      return reply.send({ balance: wallet.balance });
    } catch (error) {
      if (error instanceof WalletError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });
}
