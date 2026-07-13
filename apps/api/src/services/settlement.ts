import type { PrismaClient, SettlementBatchStatus } from '@prisma/client';

export class SettlementError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SettlementError';
  }
}

export function createSettlementService(prisma: PrismaClient) {
  return {
    async refresh(now = new Date()) {
      const noShows = await prisma.booking.updateMany({
        where: { status: 'CONFIRMED', slot: { endAt: { lt: now } } },
        data: { status: 'NO_SHOW', noShowMarkedAt: now },
      });
      const payables = await prisma.gymPayable.updateMany({
        where: { status: 'PENDING', eligibleAt: { lte: now } },
        data: { status: 'ELIGIBLE' },
      });
      return { noShowsMarked: noShows.count, payablesMadeEligible: payables.count };
    },

    async createBatch(periodStart: Date, periodEnd: Date) {
      if (periodStart >= periodEnd) throw new SettlementError('Période de règlement invalide.');
      return prisma.$transaction(async tx => {
        const payables = await tx.gymPayable.findMany({
          where: {
            status: 'ELIGIBLE',
            eligibleAt: { gte: periodStart, lte: periodEnd },
          },
          select: { id: true, grossAmountMad: true, commissionMad: true, netAmountMad: true },
        });
        if (payables.length === 0) {
          throw new SettlementError('Aucun montant éligible sur cette période.');
        }
        const totals = payables.reduce(
          (sum, payable) => ({
            gross: sum.gross + payable.grossAmountMad,
            commission: sum.commission + payable.commissionMad,
            net: sum.net + payable.netAmountMad,
          }),
          { gross: 0, commission: 0, net: 0 }
        );
        const batch = await tx.settlementBatch.create({
          data: {
            periodStart,
            periodEnd,
            grossAmountMad: totals.gross,
            commissionAmountMad: totals.commission,
            netAmountMad: totals.net,
          },
        });
        await tx.gymPayable.updateMany({
          where: { id: { in: payables.map(p => p.id) }, status: 'ELIGIBLE' },
          data: { status: 'IN_BATCH', batchId: batch.id },
        });
        return batch;
      });
    },

    async listBatches() {
      return prisma.settlementBatch.findMany({
        include: {
          payables: {
            include: {
              facility: { select: { id: true, name: true } },
              partner: { select: { id: true, email: true, firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      });
    },

    async updateBatch(
      batchId: string,
      status: SettlementBatchStatus,
      externalReference?: string
    ) {
      const batch = await prisma.settlementBatch.findUnique({ where: { id: batchId } });
      if (!batch) throw new SettlementError('Lot de règlement introuvable.');
      const allowed: Record<SettlementBatchStatus, SettlementBatchStatus[]> = {
        DRAFT: ['APPROVED', 'FAILED'],
        APPROVED: ['PROCESSING', 'FAILED'],
        PROCESSING: ['PAID', 'FAILED'],
        PAID: [],
        FAILED: ['APPROVED'],
      };
      if (!allowed[batch.status].includes(status)) {
        throw new SettlementError(`Transition ${batch.status} → ${status} non autorisée.`);
      }
      return prisma.$transaction(async tx => {
        const paidAt = status === 'PAID' ? new Date() : undefined;
        const updated = await tx.settlementBatch.update({
          where: { id: batchId },
          data: { status, externalReference, paidAt },
        });
        if (status === 'PAID') {
          await tx.gymPayable.updateMany({
            where: { batchId, status: 'IN_BATCH' },
            data: { status: 'PAID', paidAt },
          });
        } else if (status === 'FAILED') {
          await tx.gymPayable.updateMany({
            where: { batchId, status: 'IN_BATCH' },
            data: { status: 'FAILED' },
          });
        } else if (status === 'APPROVED' && batch.status === 'FAILED') {
          await tx.gymPayable.updateMany({
            where: { batchId, status: 'FAILED' },
            data: { status: 'IN_BATCH' },
          });
        }
        return updated;
      });
    },
  };
}

export type SettlementService = ReturnType<typeof createSettlementService>;
