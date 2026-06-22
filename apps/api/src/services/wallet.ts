import type { PrismaClient, TransactionType } from '@prisma/client';
import Stripe from 'stripe';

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
  paymentMethodId?: string;
}

export interface PurchaseResponse {
  clientSecret: string;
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
  { id: 'starter', credits: 10, price: 1500, currency: 'eur', bonusCredits: 0 },
  { id: 'regular', credits: 25, price: 3000, currency: 'eur', bonusCredits: 5 },
  { id: 'premium', credits: 60, price: 6000, currency: 'eur', bonusCredits: 15 },
];

export interface WalletService {
  getWallet(userId: string): Promise<WalletResponse>;
  getTransactions(userId: string): Promise<TransactionResponse[]>;
  createPurchaseIntent(userId: string, input: PurchaseInput): Promise<PurchaseResponse>;
  fulfillPurchase(userId: string, packageId: string, paymentIntentId: string): Promise<void>;
}

export function createWalletService(prisma: PrismaClient, stripe: Stripe | null): WalletService {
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

      if (!stripe) {
        throw new WalletError('Paiement non configuré.');
      }

      const paymentIntent = await stripe.paymentIntents.create({
        amount: pkg.price,
        currency: pkg.currency,
        automatic_payment_methods: { enabled: true },
        metadata: {
          userId,
          packageId: pkg.id,
        },
      });

      return {
        clientSecret: paymentIntent.client_secret ?? '',
        packageId: pkg.id,
      };
    },

    async fulfillPurchase(userId, packageId, paymentIntentId) {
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
          where: { stripePaymentIntentId: paymentIntentId },
        });

        if (existingTx) {
          return;
        }

        const totalCredits = pkg.credits + pkg.bonusCredits;

        await tx.wallet.update({
          where: { id: wallet.id },
          data: { balance: { increment: totalCredits } },
        });

        await tx.transaction.create({
          data: {
            walletId: wallet.id,
            type: 'PURCHASE',
            amount: pkg.price,
            currency: pkg.currency.toUpperCase(),
            stripePaymentIntentId: paymentIntentId,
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
