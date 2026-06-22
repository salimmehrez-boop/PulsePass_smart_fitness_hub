import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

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

  // ── Payouts preview ────────────────────────────────────────────────────────

  app.get('/payouts', { preHandler: adminGuard }, async (_request, reply) => {
    const checkedInBookings = await app.prisma.booking.findMany({
      where: { status: 'CHECKED_IN' },
      select: {
        creditsDeducted: true,
        slot: {
          select: {
            facilityId: true,
            facility: {
              select: {
                partnerId: true,
                name: true,
                partner: {
                  select: { id: true, email: true, firstName: true, lastName: true },
                },
              },
            },
          },
        },
      },
    });

    const payoutMap = new Map<
      string,
      {
        partner: { id: string; email: string; firstName: string | null; lastName: string | null };
        facilities: Map<string, { name: string; credits: number }>;
        totalCredits: number;
      }
    >();

    for (const booking of checkedInBookings) {
      const { facility } = booking.slot;
      const partnerId = facility.partnerId;

      if (!payoutMap.has(partnerId)) {
        payoutMap.set(partnerId, {
          partner: facility.partner,
          facilities: new Map(),
          totalCredits: 0,
        });
      }

      const entry = payoutMap.get(partnerId)!;
      entry.totalCredits += booking.creditsDeducted;

      const facilityEntry = entry.facilities.get(facility.name) ?? {
        name: facility.name,
        credits: 0,
      };
      facilityEntry.credits += booking.creditsDeducted;
      entry.facilities.set(facility.name, facilityEntry);
    }

    const payouts = Array.from(payoutMap.values()).map(entry => ({
      partner: entry.partner,
      totalCredits: entry.totalCredits,
      facilities: Array.from(entry.facilities.values()),
    }));

    payouts.sort((a, b) => b.totalCredits - a.totalCredits);

    return reply.send(payouts);
  });
}
