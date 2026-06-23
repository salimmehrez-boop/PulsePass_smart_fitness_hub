import type { PrismaClient, TransactionType } from '@prisma/client';
import type { CmiService } from './cmi.js';
import crypto from 'crypto';

export interface WalletResponse {
  balance: number;
}

export interface TransactionResponse {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  createdAt: string;
}

export interface PurchaseInput {
  packageId: string;
}

export interface PurchaseResponse {
  paymentUrl: string;
  packageId: string;
}

export interface CreditPackage {
  id: string;
  credits: number;
  price: number;
  currency: string;
  bonusCredits: number;
}

export const CREDIT_PACKAGES: CreditPackage[] = [
  { id: 'starter', credits: 10, price: 15000, currency: 'mad', bonusCredits: 0 },
  { id: 'regular', credits: 25, price: 30000, currency: 'mad', bonusCredits: 5 },
  { id: 'premium', credits: 60, price: 60000, currency: 'mad', bonusCredits: 15 },
];

export interface WalletService {
  getWallet(userId: string): Promise<WalletResponse>;
  getTransactions(userId: string): Promise<TransactionResponse[]>;
  createPurchaseIntent(userId: string, input: PurchaseInput): Promise<PurchaseResponse>;
  fulfillPurchase(userId: string, packageId: string, cmiOrderId: string): Promise<void>;
}

export function createWalletService(prisma: PrismaClient, cmi: CmiService): WalletService {
  return {
    async getWallet(userId) {
      const wallet = await prisma.wallet.upsert({
        where: { userId },
        create: { userId, balance: 0 },
        update: {},
      });

      return { balance: wallet.balance };
    },

    async getTransactions(userId) {
      const wallet = await prisma.wallet.findUnique({
        where: { userId },
        include: { transactions: { orderBy: { createdAt: 'desc' } } },
      });

      if (!wallet) return [];

      return wallet.transactions.map(tx => ({
        id: tx.id,
        type: tx.type,
        amount: tx.amount,
        currency: tx.currency,
        createdAt: tx.createdAt.toISOString(),
      }));
    },

    async createPurchaseIntent(userId, input) {
      const pkg = CREDIT_PACKAGES.find(p => p.id === input.packageId);
      if (!pkg) {
        throw new WalletError('Forfait inconnu.');
      }

      const orderId = crypto.randomUUID();

      // Pre-create the transaction record so /cmi/pay/:orderId can find it
      const wallet = await prisma.wallet.upsert({
        where: { userId },
        create: { userId, balance: 0 },
        update: {},
      });

      await prisma.transaction.create({
        data: {
          walletId: wallet.id,
          type: 'PURCHASE',
          amount: pkg.price,
          currency: pkg.currency.toUpperCase(),
          cmiOrderId: orderId,
        },
      });

      const paymentUrl = cmi.getPaymentUrl(orderId);

      return { paymentUrl, packageId: pkg.id };
    },

    async fulfillPurchase(userId, packageId, cmiOrderId) {
      const pkg = CREDIT_PACKAGES.find(p => p.id === packageId);
      if (!pkg) {
        throw new WalletError('Forfait inconnu.');
      }

      await prisma.$transaction(async tx => {
        const wallet = await tx.wallet.upsert({
          where: { userId },
          create: { userId, balance: 0 },
          update: {},
        });

        const existingTx = await tx.transaction.findFirst({
          where: { cmiOrderId, walletId: wallet.id },
        });

        if (!existingTx) return;

        // Check if already fulfilled (balance was already incremented)
        // We mark fulfillment by checking if a CREDIT transaction exists for this order
        const alreadyFulfilled = await tx.transaction.findFirst({
          where: { cmiOrderId, type: 'CREDIT' },
        });
        if (alreadyFulfilled) return;

        const totalCredits = pkg.credits + pkg.bonusCredits;

        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: totalCredits } },
        });

        await tx.transaction.create({
          data: {
            walletId: wallet.id,
            type: 'CREDIT',
            amount: totalCredits,
            currency: pkg.currency.toUpperCase(),
            cmiOrderId,
          },
        });
      });
    },
  };
}

export class WalletError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WalletError';
  }
}
