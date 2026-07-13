import type { FundingSource, Prisma, PrismaClient, TransactionType } from '@prisma/client';
import type { CmiService } from './cmi.js';
import crypto from 'crypto';

export interface WalletResponse {
  balance: number;
  employerBalance: number;
  employeeBalance: number;
  promotionalBalance: number;
}

export interface TransactionResponse {
  id: string;
  type: TransactionType;
  amount: number;
  currency: string;
  fundingSource: FundingSource | null;
  bookingId: string | null;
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
  { id: 'starter', credits: 50, price: 5000, currency: 'mad', bonusCredits: 0 },
  { id: 'regular', credits: 100, price: 10000, currency: 'mad', bonusCredits: 5 },
  { id: 'premium', credits: 150, price: 15000, currency: 'mad', bonusCredits: 10 },
];

export interface WalletService {
  getWallet(userId: string): Promise<WalletResponse>;
  getTransactions(userId: string): Promise<TransactionResponse[]>;
  createPurchaseIntent(userId: string, input: PurchaseInput): Promise<PurchaseResponse>;
  fulfillPurchase(userId: string, packageId: string, cmiOrderId: string): Promise<void>;
}

export async function creditWallet(
  tx: Prisma.TransactionClient,
  input: {
    userId: string;
    amount: number;
    source: FundingSource;
    type?: TransactionType;
    organizationId?: string;
    cmiOrderId?: string;
  }
) {
  const wallet = await tx.wallet.upsert({
    where: { userId: input.userId },
    create: { userId: input.userId },
    update: {},
  });
  const sourceField =
    input.source === 'EMPLOYER'
      ? 'employerBalance'
      : input.source === 'PROMOTIONAL'
        ? 'promotionalBalance'
        : 'employeeBalance';
  const updated = await tx.wallet.update({
    where: { id: wallet.id },
    data: { balance: { increment: input.amount }, [sourceField]: { increment: input.amount } },
  });
  await tx.transaction.create({
    data: {
      walletId: wallet.id,
      type: input.type ?? 'CREDIT',
      amount: input.amount,
      currency: 'MAD',
      fundingSource: input.source,
      organizationId: input.organizationId,
      cmiOrderId: input.cmiOrderId,
    },
  });
  return updated;
}

export function createWalletService(prisma: PrismaClient, cmi: CmiService): WalletService {
  return {
    async getWallet(userId) {
      const wallet = await prisma.wallet.upsert({
        where: { userId },
        create: { userId, balance: 0 },
        update: {},
      });

      return {
        balance: wallet.balance,
        employerBalance: wallet.employerBalance,
        employeeBalance: wallet.employeeBalance,
        promotionalBalance: wallet.promotionalBalance,
      };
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
        fundingSource: tx.fundingSource,
        bookingId: tx.bookingId,
        createdAt: tx.createdAt.toISOString(),
      }));
    },

    async createPurchaseIntent(userId, input) {
      const pkg = CREDIT_PACKAGES.find(p => p.id === input.packageId);
      if (!pkg) {
        throw new WalletError('Forfait inconnu.');
      }

      const [membership, currentWallet] = await Promise.all([
        prisma.organizationMember.findFirst({
          where: {
            userId,
            status: 'ACTIVE',
            organization: { status: { in: ['PILOT', 'ACTIVE'] } },
          },
          include: { organization: true },
        }),
        prisma.wallet.findUnique({ where: { userId } }),
      ]);
      if (
        membership &&
        (currentWallet?.balance ?? 0) + pkg.credits + pkg.bonusCredits >
          membership.organization.monthlyWalletCap
      ) {
        throw new WalletError(
          `Le plafond entreprise de ${membership.organization.monthlyWalletCap} MAD serait dépassé.`
        );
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

        await creditWallet(tx, {
          userId,
          amount: pkg.credits,
          source: 'EMPLOYEE',
          cmiOrderId,
        });
        if (pkg.bonusCredits > 0) {
          await creditWallet(tx, {
            userId,
            amount: pkg.bonusCredits,
            source: 'PROMOTIONAL',
            type: 'BONUS',
            cmiOrderId,
          });
        }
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
