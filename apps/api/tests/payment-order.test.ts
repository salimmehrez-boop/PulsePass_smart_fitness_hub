import type { PrismaClient } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import {
  confirmPaymentRefund,
  PaymentOrderError,
  processCmiCallback,
} from '../src/services/paymentOrder.js';

function paymentHarness() {
  const order = {
    id: 'payment-1',
    orderId: 'order-1',
    userId: 'user-1',
    type: 'EVENT_REGISTRATION' as const,
    status: 'PENDING',
    amountCentimes: 12_500,
    currencyCode: '504',
    packageId: null,
    eventRegistrationId: 'registration-1',
  };
  const registration = {
    id: 'registration-1',
    eventId: 'event-1',
    status: 'PENDING_PAYMENT',
    event: { id: 'event-1', registeredCount: 2, capacity: 10 },
  };

  const tx = {
    paymentOrder: {
      updateMany: vi.fn(async ({ where, data }) => {
        if (where.status === 'PENDING' && order.status === 'PENDING') {
          Object.assign(order, data);
          return { count: 1 };
        }
        return { count: 0 };
      }),
      update: vi.fn(async ({ data }) => {
        Object.assign(order, data);
        return order;
      }),
    },
    eventRegistration: {
      findUnique: vi.fn(async () => registration),
      update: vi.fn(async ({ data }) => {
        Object.assign(registration, data);
        return registration;
      }),
    },
    event: {
      update: vi.fn(async () => {
        registration.event.registeredCount += 1;
        return registration.event;
      }),
    },
  };
  const prisma = {
    paymentOrder: {
      findUnique: vi.fn(async () => order),
      updateMany: tx.paymentOrder.updateMany,
    },
    $transaction: vi.fn(async callback => callback(tx)),
  } as unknown as PrismaClient;

  return { prisma, order, registration, tx };
}

const approvedCallback = {
  oid: 'order-1',
  ProcReturnCode: '00',
  amount: '125.00',
  currency: '504',
  TransId: 'cmi-transaction-1',
};

describe('Payment orders', () => {
  it('rejects a callback whose amount differs from the immutable order', async () => {
    const { prisma } = paymentHarness();
    await expect(
      processCmiCallback(prisma, { ...approvedCallback, amount: '124.99' })
    ).rejects.toMatchObject<Partial<PaymentOrderError>>({
      code: 'AMOUNT_MISMATCH',
    });
  });

  it('rejects a callback in another currency', async () => {
    const { prisma } = paymentHarness();
    await expect(
      processCmiCallback(prisma, { ...approvedCallback, currency: '978' })
    ).rejects.toMatchObject<Partial<PaymentOrderError>>({
      code: 'CURRENCY_MISMATCH',
    });
  });

  it('fulfils an approved order once and treats a repeated callback as a duplicate', async () => {
    const { prisma, order, registration, tx } = paymentHarness();

    await expect(processCmiCallback(prisma, approvedCallback)).resolves.toBe(
      'PAID'
    );
    await expect(processCmiCallback(prisma, approvedCallback)).resolves.toBe(
      'DUPLICATE'
    );

    expect(order.status).toBe('PAID');
    expect(registration.status).toBe('CONFIRMED');
    expect(registration.event.registeredCount).toBe(3);
    expect(tx.eventRegistration.update).toHaveBeenCalledTimes(1);
    expect(tx.event.update).toHaveBeenCalledTimes(1);
  });

  it('confirms an event refund once and retains the CMI back-office reference', async () => {
    const order = {
      id: 'payment-2',
      orderId: 'order-2',
      userId: 'user-1',
      type: 'EVENT_REGISTRATION',
      status: 'REFUND_PENDING',
      amountCentimes: 12_500,
      eventRegistrationId: 'registration-2',
      transactions: [],
    };
    const registration = {
      id: 'registration-2',
      eventId: 'event-2',
      status: 'CONFIRMED',
    };
    const tx = {
      paymentOrder: {
        findUnique: vi.fn(async () => order),
        updateMany: vi.fn(async ({ data }) => {
          if (order.status !== 'REFUND_PENDING') return { count: 0 };
          Object.assign(order, data);
          return { count: 1 };
        }),
        update: vi.fn(async ({ data }) => {
          Object.assign(order, data);
          return order;
        }),
      },
      eventRegistration: {
        findUnique: vi.fn(async () => registration),
        update: vi.fn(async ({ data }) => {
          Object.assign(registration, data);
          return registration;
        }),
      },
      event: { update: vi.fn(async () => ({})) },
    };
    const prisma = {
      $transaction: vi.fn(async callback => callback(tx)),
    } as unknown as PrismaClient;

    await confirmPaymentRefund(prisma, 'order-2', 'CMI-REFUND-42');
    await confirmPaymentRefund(prisma, 'order-2', 'CMI-REFUND-42');

    expect(order.status).toBe('REFUNDED');
    expect(order).toMatchObject({
      refundProviderReference: 'CMI-REFUND-42',
      refundedAmountCentimes: 12_500,
    });
    expect(registration.status).toBe('CANCELLED');
    expect(tx.event.update).toHaveBeenCalledTimes(1);
  });
});
