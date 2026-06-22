import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import Stripe from 'stripe';
import { createWalletService, type WalletService } from '../services/wallet.js';

declare module 'fastify' {
  interface FastifyInstance {
    walletService: WalletService;
    stripe: Stripe | null;
  }
}

export const walletPlugin = fp(async (app: FastifyInstance) => {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const stripe = stripeSecretKey ? new Stripe(stripeSecretKey) : null;

  app.decorate('stripe', stripe);
  app.decorate('walletService', createWalletService(app.prisma, stripe));
});
