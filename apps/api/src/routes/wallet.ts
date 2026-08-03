import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { getAuthUser } from '../lib/auth.js';
import { WalletError, CREDIT_PACKAGES, creditWallet } from '../services/wallet.js';

const purchaseSchema = z.object({
  packageId: z.string().min(1),
}).strict();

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
      const wallet = await app.prisma.$transaction(async tx => {
        let updated = await creditWallet(tx, {
          userId: authUser.sub,
          amount: pkg.credits,
          source: 'EMPLOYEE',
        });
        if (pkg.bonusCredits > 0) {
          updated = await creditWallet(tx, {
            userId: authUser.sub,
            amount: pkg.bonusCredits,
            source: 'PROMOTIONAL',
            type: 'BONUS',
          });
        }
        return updated;
      });
      return reply.send({
        balance: wallet.balance,
        employerBalance: wallet.employerBalance,
        employeeBalance: wallet.employeeBalance,
        promotionalBalance: wallet.promotionalBalance,
      });
    } catch (error) {
      if (error instanceof WalletError) {
        return reply.status(400).send({ error: error.message });
      }
      throw error;
    }
  });
}
