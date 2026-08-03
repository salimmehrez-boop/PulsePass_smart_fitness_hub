import { PrismaClient } from '@prisma/client';
import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';

config({ path: fileURLToPath(new URL('../.env', import.meta.url)) });

const prisma = new PrismaClient();
const EMPLOYEE_EMAIL = 'employee@pulsepass.app';

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Demo data reset is disabled in production.');
  }

  const employee = await prisma.user.findUnique({
    where: { email: EMPLOYEE_EMAIL },
    include: { wallet: true },
  });
  if (!employee?.wallet) {
    throw new Error(`Demo employee or wallet not found: ${EMPLOYEE_EMAIL}`);
  }

  const result = await prisma.$transaction(async tx => {
    // Slots are operational test data; facilities remain the Excel-backed
    // catalogue. Cascades remove their bookings and gym payables.
    const slots = await tx.timeSlot.deleteMany();
    const batches = await tx.settlementBatch.deleteMany();

    const transactions = await tx.transaction.deleteMany({
      where: { walletId: employee.wallet!.id },
    });
    const paymentOrders = await tx.paymentOrder.deleteMany({
      where: { userId: employee.id, type: 'WALLET_TOP_UP' },
    });
    await tx.wallet.update({
      where: { id: employee.wallet!.id },
      data: {
        balance: 400,
        employerBalance: 250,
        employeeBalance: 150,
        promotionalBalance: 0,
      },
    });

    return {
      removedSlots: slots.count,
      removedSettlementBatches: batches.count,
      removedWalletTransactions: transactions.count,
      removedWalletPaymentOrders: paymentOrders.count,
    };
  });

  const facilityCount = await prisma.facility.count();
  console.warn(
    JSON.stringify(
      {
        ...result,
        preservedFacilities: facilityCount,
        employeeWalletBalance: 400,
        baseline: 'No slots, bookings, check-ins or gym payables',
      },
      null,
      2
    )
  );
}

main()
  .catch(error => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
