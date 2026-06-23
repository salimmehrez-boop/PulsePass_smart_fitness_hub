import fp from 'fastify-plugin';
import type { FastifyInstance } from 'fastify';
import { createWalletService, type WalletService } from '../services/wallet.js';

declare module 'fastify' {
  interface FastifyInstance {
    walletService: WalletService;
  }
}

export const walletPlugin = fp(async (app: FastifyInstance) => {
  app.decorate('walletService', createWalletService(app.prisma, app.cmiService));
}, { dependencies: ['prismaPlugin', 'cmiPlugin'] });
