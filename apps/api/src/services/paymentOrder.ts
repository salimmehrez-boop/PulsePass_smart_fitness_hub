import crypto from 'crypto';
import type { Prisma, PrismaClient } from '@prisma/client';
import { CREDIT_PACKAGES, creditWallet } from './wallet.js';

export class PaymentOrderError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'NOT_FOUND'
      | 'FORBIDDEN'
      | 'INVALID_STATE'
      | 'AMOUNT_MISMATCH'
      | 'CURRENCY_MISMATCH' = 'INVALID_STATE'
  ) {
    super(message);
    this.name = 'PaymentOrderError';
  }
}

function amountToCentimes(value: string | undefined): number | null {
  if (!value || !/^\d+(?:[.,]\d{1,2})?$/.test(value.trim())) return null;
  const normalized = value.trim().replace(',', '.');
  const [whole, decimals = ''] = normalized.split('.');
  const result = Number(whole) * 100 + Number(decimals.padEnd(2, '0'));
  return Number.isSafeInteger(result) ? result : null;
}

function callbackFingerprint(body: Record<string, string>): string {
  const safeFields = [
    body.oid ?? '',
    body.ProcReturnCode ?? '',
    body.amount ?? '',
    body.currency ?? '',
    body.TransId ?? body.transId ?? '',
  ];
  return crypto.createHash('sha256').update(safeFields.join('|')).digest('hex');
}

async function fulfillPaidOrder(
  tx: Prisma.TransactionClient,
  order: {
    id: string;
    orderId: string;
    userId: string;
    type: 'WALLET_TOP_UP' | 'EVENT_REGISTRATION';
    packageId: string | null;
    eventRegistrationId: string | null;
  }
) {
  if (order.type === 'WALLET_TOP_UP') {
    const pkg = CREDIT_PACKAGES.find(item => item.id === order.packageId);
    if (!pkg) throw new PaymentOrderError('Forfait de crédits introuvable.');

    await creditWallet(tx, {
      userId: order.userId,
      amount: pkg.credits,
      source: 'EMPLOYEE',
      cmiOrderId: order.orderId,
      paymentOrderId: order.id,
    });
    if (pkg.bonusCredits > 0) {
      await creditWallet(tx, {
        userId: order.userId,
        amount: pkg.bonusCredits,
        source: 'PROMOTIONAL',
        type: 'BONUS',
        cmiOrderId: order.orderId,
        paymentOrderId: order.id,
      });
    }
    return;
  }

  if (!order.eventRegistrationId) {
    throw new PaymentOrderError("L'ordre n'est lié à aucune inscription.");
  }
  const registration = await tx.eventRegistration.findUnique({
    where: { id: order.eventRegistrationId },
    include: { event: true },
  });
  if (!registration || registration.status !== 'PENDING_PAYMENT') {
    throw new PaymentOrderError("L'inscription n'attend plus ce paiement.");
  }
  const willBeFull =
    registration.event.registeredCount + 1 >= registration.event.capacity;
  await tx.eventRegistration.update({
    where: { id: registration.id },
    data: { status: 'CONFIRMED' },
  });
  await tx.event.update({
    where: { id: registration.eventId },
    data: {
      registeredCount: { increment: 1 },
      ...(willBeFull && { status: 'FULL' }),
    },
  });
}

export async function processCmiCallback(
  prisma: PrismaClient,
  body: Record<string, string>
): Promise<'PAID' | 'FAILED' | 'DUPLICATE'> {
  const orderId = body.oid;
  if (!orderId) throw new PaymentOrderError('Identifiant de commande absent.', 'NOT_FOUND');

  const order = await prisma.paymentOrder.findUnique({ where: { orderId } });
  if (!order) throw new PaymentOrderError('Commande introuvable.', 'NOT_FOUND');

  const receivedAmount = amountToCentimes(body.amount);
  if (receivedAmount !== order.amountCentimes) {
    throw new PaymentOrderError('Montant du callback incorrect.', 'AMOUNT_MISMATCH');
  }
  if (body.currency !== order.currencyCode) {
    throw new PaymentOrderError('Devise du callback incorrecte.', 'CURRENCY_MISMATCH');
  }

  const fingerprint = callbackFingerprint(body);
  if (body.ProcReturnCode !== '00') {
    const failed = await prisma.paymentOrder.updateMany({
      where: { id: order.id, status: 'PENDING' },
      data: {
        status: 'FAILED',
        providerResponseCode: body.ProcReturnCode ?? null,
        providerTransactionId: body.TransId ?? body.transId ?? null,
        lastCallbackFingerprint: fingerprint,
      },
    });
    return failed.count === 1 ? 'FAILED' : 'DUPLICATE';
  }

  return prisma.$transaction(async tx => {
    const claimed = await tx.paymentOrder.updateMany({
      where: { id: order.id, status: 'PENDING' },
      data: {
        status: 'PROCESSING',
        providerResponseCode: body.ProcReturnCode,
        providerTransactionId: body.TransId ?? body.transId ?? null,
        lastCallbackFingerprint: fingerprint,
      },
    });
    if (claimed.count !== 1) return 'DUPLICATE';

    await fulfillPaidOrder(tx, order);
    await tx.paymentOrder.update({
      where: { id: order.id },
      data: { status: 'PAID', paidAt: new Date() },
    });
    return 'PAID';
  });
}

export async function cancelPaymentOrder(
  prisma: PrismaClient,
  orderId: string,
  actor: { userId: string; isAdmin: boolean },
  reason: string
) {
  const order = await prisma.paymentOrder.findUnique({ where: { orderId } });
  if (!order) throw new PaymentOrderError('Commande introuvable.', 'NOT_FOUND');
  if (!actor.isAdmin && order.userId !== actor.userId) {
    throw new PaymentOrderError('Accès refusé.', 'FORBIDDEN');
  }
  const updated = await prisma.paymentOrder.updateMany({
    where: { id: order.id, status: { in: ['PENDING', 'FAILED'] } },
    data: { status: 'CANCELLED', cancellationReason: reason, cancelledAt: new Date() },
  });
  if (updated.count !== 1) {
    throw new PaymentOrderError('Cette commande ne peut plus être annulée.');
  }
  return prisma.paymentOrder.findUniqueOrThrow({ where: { id: order.id } });
}

export async function requestPaymentRefund(
  prisma: PrismaClient,
  orderId: string,
  reason: string
) {
  const updated = await prisma.paymentOrder.updateMany({
    where: { orderId, status: 'PAID' },
    data: { status: 'REFUND_PENDING', refundReason: reason, refundRequestedAt: new Date() },
  });
  if (updated.count !== 1) {
    throw new PaymentOrderError('Seule une commande payée peut être remboursée.');
  }
  return prisma.paymentOrder.findUniqueOrThrow({ where: { orderId } });
}

export async function confirmPaymentRefund(
  prisma: PrismaClient,
  orderId: string,
  providerReference: string
) {
  return prisma.$transaction(async tx => {
    const order = await tx.paymentOrder.findUnique({
      where: { orderId },
      include: { transactions: true },
    });
    if (!order) throw new PaymentOrderError('Commande introuvable.', 'NOT_FOUND');
    const claimed = await tx.paymentOrder.updateMany({
      where: { id: order.id, status: 'REFUND_PENDING' },
      data: { status: 'PROCESSING' },
    });
    if (claimed.count !== 1) {
      if (order.status === 'REFUNDED') return order;
      throw new PaymentOrderError("Le remboursement n'est pas en attente.");
    }

    if (order.type === 'WALLET_TOP_UP') {
      const wallet = await tx.wallet.findUnique({ where: { userId: order.userId } });
      if (!wallet) throw new PaymentOrderError('Portefeuille introuvable.');
      const originals = order.transactions.filter(item =>
        ['CREDIT', 'BONUS'].includes(item.type)
      );
      const totalCredits = originals.reduce((sum, item) => sum + item.amount, 0);
      const sourceTotals = originals.reduce(
        (totals, item) => {
          const source = item.fundingSource ?? 'EMPLOYEE';
          totals[source] += item.amount;
          return totals;
        },
        { EMPLOYER: 0, EMPLOYEE: 0, PROMOTIONAL: 0 }
      );
      if (
        wallet.balance < totalCredits ||
        wallet.employerBalance < sourceTotals.EMPLOYER ||
        wallet.employeeBalance < sourceTotals.EMPLOYEE ||
        wallet.promotionalBalance < sourceTotals.PROMOTIONAL
      ) {
        throw new PaymentOrderError(
          'Solde insuffisant pour rembourser : des crédits ont déjà été consommés.'
        );
      }
      for (const original of originals) {
        const sourceField =
          original.fundingSource === 'EMPLOYER'
            ? 'employerBalance'
            : original.fundingSource === 'PROMOTIONAL'
              ? 'promotionalBalance'
              : 'employeeBalance';
        await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            balance: { decrement: original.amount },
            [sourceField]: { decrement: original.amount },
          },
        });
        await tx.transaction.create({
          data: {
            walletId: wallet.id,
            type: 'REFUND',
            amount: -original.amount,
            currency: 'MAD',
            fundingSource: original.fundingSource,
            cmiOrderId: order.orderId,
            paymentOrderId: order.id,
          },
        });
      }
    } else if (order.eventRegistrationId) {
      const reg = await tx.eventRegistration.findUnique({
        where: { id: order.eventRegistrationId },
      });
      if (reg?.status === 'CONFIRMED') {
        await tx.eventRegistration.update({
          where: { id: reg.id },
          data: { status: 'CANCELLED' },
        });
        await tx.event.update({
          where: { id: reg.eventId },
          data: { registeredCount: { decrement: 1 } },
        });
      }
    }

    return tx.paymentOrder.update({
      where: { id: order.id },
      data: {
        status: 'REFUNDED',
        refundProviderReference: providerReference,
        refundedAmountCentimes: order.amountCentimes,
        refundedAt: new Date(),
      },
    });
  });
}
