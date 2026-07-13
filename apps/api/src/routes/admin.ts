import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { SettlementError } from '../services/settlement.js';

const updateUserSchema = z.object({
  role: z.enum(['USER', 'PARTNER', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
});

const listUsersSchema = z.object({
  role: z.enum(['USER', 'PARTNER', 'ADMIN']).optional(),
  isActive: z.enum(['true', 'false']).optional(),
  search: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
});
const settlementPeriodSchema = z.object({
  periodStart: z.coerce.date(),
  periodEnd: z.coerce.date(),
});
const settlementStatusSchema = z.object({
  status: z.enum(['APPROVED', 'PROCESSING', 'PAID', 'FAILED']),
  externalReference: z.string().min(1).optional(),
});
const slotCommercialTermsSchema = z.object({
  gymPayoutMad: z.number().int().positive().nullable().optional(),
  commissionRateBps: z.number().int().min(0).max(10_000).optional(),
  cancellationWindowHours: z.number().int().min(0).max(168).optional(),
});

export async function adminRoutes(app: FastifyInstance) {
  const adminGuard = [app.authenticate, app.authorize(['ADMIN'])];

  // ── Stats dashboard ────────────────────────────────────────────────────────

  app.get('/stats', { preHandler: adminGuard }, async (_request, reply) => {
    const [
      totalUsers,
      totalPartners,
      totalFacilities,
      totalBookings,
      checkedInBookings,
      openBuddySessions,
      totalRevenue,
    ] = await Promise.all([
      app.prisma.user.count({ where: { role: 'USER', isActive: true } }),
      app.prisma.user.count({ where: { role: 'PARTNER', isActive: true } }),
      app.prisma.facility.count(),
      app.prisma.booking.count(),
      app.prisma.booking.count({ where: { status: 'CHECKED_IN' } }),
      app.prisma.buddySession.count({ where: { status: 'OPEN' } }),
      app.prisma.transaction.aggregate({
        _sum: { amount: true },
        where: { type: 'PURCHASE' },
      }),
    ]);

    return reply.send({
      totalUsers,
      totalPartners,
      totalFacilities,
      totalBookings,
      checkedInBookings,
      openBuddySessions,
      totalRevenueCents: totalRevenue._sum.amount ?? 0,
    });
  });

  // ── Users ──────────────────────────────────────────────────────────────────

  app.get('/users', { preHandler: adminGuard }, async (request, reply) => {
    const query = listUsersSchema.safeParse(request.query);
    if (!query.success) {
      return reply.status(400).send({ error: query.error.flatten() });
    }

    const { role, isActive, search, limit, offset } = query.data;

    const where = {
      ...(role ? { role } : {}),
      ...(isActive !== undefined ? { isActive: isActive === 'true' } : {}),
      ...(search
        ? {
            OR: [
              { email: { contains: search, mode: 'insensitive' as const } },
              { firstName: { contains: search, mode: 'insensitive' as const } },
              { lastName: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      app.prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          emailVerified: true,
          createdAt: true,
          _count: { select: { bookings: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: limit,
        skip: offset,
      }),
      app.prisma.user.count({ where }),
    ]);

    return reply.send({
      users: users.map(u => ({
        ...u,
        emailVerified: u.emailVerified?.toISOString() ?? null,
        createdAt: u.createdAt.toISOString(),
        bookingCount: u._count.bookings,
      })),
      total,
      limit,
      offset,
    });
  });

  app.patch('/users/:id', { preHandler: adminGuard }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const result = updateUserSchema.safeParse(request.body);
    if (!result.success) {
      return reply.status(400).send({ error: result.error.flatten() });
    }

    if (Object.keys(result.data).length === 0) {
      return reply.status(400).send({ error: 'Aucun champ à mettre à jour.' });
    }

    const user = await app.prisma.user.update({
      where: { id },
      data: result.data,
      select: { id: true, email: true, role: true, isActive: true },
    });

    return reply.send(user);
  });

  // ── Facilities ─────────────────────────────────────────────────────────────

  app.get('/facilities', { preHandler: adminGuard }, async (_request, reply) => {
    const facilities = await app.prisma.facility.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        partner: { select: { id: true, email: true, firstName: true, lastName: true } },
        _count: { select: { slots: true } },
      },
    });

    // Booking counts per facility
    const facilityIds = facilities.map(f => f.id);
    const bookingCounts = await app.prisma.booking.groupBy({
      by: ['slotId'],
      where: {
        slot: { facilityId: { in: facilityIds } },
      },
      _count: { id: true },
    });

    const slotIds = bookingCounts.map(b => b.slotId);
    const slots = await app.prisma.timeSlot.findMany({
      where: { id: { in: slotIds } },
      select: { id: true, facilityId: true },
    });
    const slotToFacility = new Map(slots.map(s => [s.id, s.facilityId]));
    const facilityBookingCount = new Map<string, number>();
    for (const bc of bookingCounts) {
      const facilityId = slotToFacility.get(bc.slotId);
      if (facilityId) {
        facilityBookingCount.set(
          facilityId,
          (facilityBookingCount.get(facilityId) ?? 0) + bc._count.id
        );
      }
    }

    return reply.send(
      facilities.map(f => ({
        id: f.id,
        name: f.name,
        address: f.address,
        createdAt: f.createdAt.toISOString(),
        partner: f.partner,
        slotCount: f._count.slots,
        bookingCount: facilityBookingCount.get(f.id) ?? 0,
      }))
    );
  });

  app.delete('/facilities/:id', { preHandler: adminGuard }, async (request, reply) => {
    const { id } = request.params as { id: string };

    const facility = await app.prisma.facility.findUnique({ where: { id } });
    if (!facility) {
      return reply.status(404).send({ error: 'Salle introuvable.' });
    }

    await app.prisma.facility.delete({ where: { id } });
    return reply.status(204).send();
  });

  app.patch('/slots/:id/commercial-terms', { preHandler: adminGuard }, async (request, reply) => {
    const parsed = slotCommercialTermsSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    const { id } = request.params as { id: string };
    const slot = await app.prisma.timeSlot.findUnique({ where: { id } });
    if (!slot) return reply.status(404).send({ error: 'Créneau introuvable.' });
    return reply.send(await app.prisma.timeSlot.update({ where: { id }, data: parsed.data }));
  });

  // ── Payouts preview ────────────────────────────────────────────────────────

  app.get('/payouts', { preHandler: adminGuard }, async (_request, reply) => {
    const payables = await app.prisma.gymPayable.findMany({
      where: { status: { in: ['ELIGIBLE', 'IN_BATCH', 'PAID'] } },
      include: {
        facility: { select: { id: true, name: true } },
        partner: { select: { id: true, email: true, firstName: true, lastName: true } },
      },
    });

    const payoutMap = new Map<
      string,
      {
        partner: { id: string; email: string; firstName: string | null; lastName: string | null };
        facilities: Map<string, { id: string; name: string; grossMad: number; netMad: number }>;
        grossMad: number;
        commissionMad: number;
        netMad: number;
      }
    >();

    for (const payable of payables) {
      const partnerId = payable.partnerId;

      if (!payoutMap.has(partnerId)) {
        payoutMap.set(partnerId, {
          partner: payable.partner,
          facilities: new Map(),
          grossMad: 0,
          commissionMad: 0,
          netMad: 0,
        });
      }

      const entry = payoutMap.get(partnerId)!;
      entry.grossMad += payable.grossAmountMad;
      entry.commissionMad += payable.commissionMad;
      entry.netMad += payable.netAmountMad;

      const facilityEntry = entry.facilities.get(payable.facilityId) ?? {
        id: payable.facility.id,
        name: payable.facility.name,
        grossMad: 0,
        netMad: 0,
      };
      facilityEntry.grossMad += payable.grossAmountMad;
      facilityEntry.netMad += payable.netAmountMad;
      entry.facilities.set(payable.facilityId, facilityEntry);
    }

    const payouts = Array.from(payoutMap.values()).map(entry => ({
      partner: entry.partner,
      grossMad: entry.grossMad,
      commissionMad: entry.commissionMad,
      netMad: entry.netMad,
      facilities: Array.from(entry.facilities.values()),
    }));

    payouts.sort((a, b) => b.netMad - a.netMad);

    return reply.send(payouts);
  });

  app.post('/settlements/refresh', { preHandler: adminGuard }, async (_request, reply) => {
    return reply.send(await app.settlementService.refresh());
  });

  app.post('/settlements/batches', { preHandler: adminGuard }, async (request, reply) => {
    const parsed = settlementPeriodSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      return reply
        .status(201)
        .send(
          await app.settlementService.createBatch(parsed.data.periodStart, parsed.data.periodEnd)
        );
    } catch (error) {
      if (error instanceof SettlementError) return reply.status(400).send({ error: error.message });
      throw error;
    }
  });

  app.get('/settlements/batches', { preHandler: adminGuard }, async (_request, reply) => {
    return reply.send(await app.settlementService.listBatches());
  });

  app.patch('/settlements/batches/:id', { preHandler: adminGuard }, async (request, reply) => {
    const parsed = settlementStatusSchema.safeParse(request.body);
    if (!parsed.success) return reply.status(400).send({ error: parsed.error.flatten() });
    try {
      const { id } = request.params as { id: string };
      return reply.send(
        await app.settlementService.updateBatch(
          id,
          parsed.data.status,
          parsed.data.externalReference
        )
      );
    } catch (error) {
      if (error instanceof SettlementError) return reply.status(400).send({ error: error.message });
      throw error;
    }
  });
}
