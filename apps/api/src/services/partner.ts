import type {
  PrismaClient,
  ActivityType,
  TimeSlotStatus,
  BookingStatus,
  EquipmentType,
  AmenityType,
  Prisma,
} from '@prisma/client';

export interface PartnerDashboardMetric {
  facilityId: string;
  facilityName: string;
  revenueCredits: number;
  netRevenueMad: number;
  checkedInBookings: number;
  totalBookings: number;
  fillRate: number;
  noShows: number;
  activeMembers: number;
  upcomingSlots: number;
}

export interface PartnerDashboard {
  periodStart: string;
  periodEnd: string;
  metrics: PartnerDashboardMetric[];
}

export interface PartnerSlotInput {
  facilityId: string;
  activityType: ActivityType;
  startAt: string;
  endAt: string;
  capacity: number;
  creditCost: number;
  gymPayoutMad?: number;
  cancellationWindowHours: number;
}

export interface PartnerSlotUpdateInput {
  activityType?: ActivityType;
  startAt?: string;
  endAt?: string;
  capacity?: number;
  creditCost?: number;
  gymPayoutMad?: number | null;
  cancellationWindowHours?: number;
  status?: TimeSlotStatus;
}

export interface PartnerSlotListItem {
  id: string;
  facilityId: string;
  facilityName: string;
  activityType: ActivityType;
  startAt: string;
  endAt: string;
  capacity: number;
  currentBookings: number;
  creditCost: number;
  gymPayoutMad: number | null;
  cancellationWindowHours: number;
  status: TimeSlotStatus;
}

export interface PartnerCheckInItem {
  id: string;
  user: { id: string; firstName: string | null; lastName: string | null; email: string };
  facility: { id: string; name: string };
  activityType: ActivityType;
  checkedInAt: string;
  creditsDeducted: number;
}

export interface PartnerPayoutItem {
  facilityId: string;
  facilityName: string;
  totalCredits: number;
  checkedInBookings: number;
  grossMad: number;
  commissionMad: number;
  netMad: number;
  paidMad: number;
  forecastMad: number;
  paidBookings: number;
  forecastBookings: number;
}

export interface PartnerFacility {
  id: string;
  name: string;
  description: string | null;
  address: string;
  equipment: EquipmentType[];
  amenities: AmenityType[];
  superficie: number | null;
  openingHours: Record<string, unknown>;
  geofencingRadius: number;
}

export interface PartnerFacilityUpdateInput {
  name?: string;
  description?: string;
  address?: string;
  equipment?: EquipmentType[];
  amenities?: AmenityType[];
  superficie?: number;
  openingHours?: Record<string, unknown>;
  geofencingRadius?: number;
}

export interface PartnerPushInput {
  facilityId?: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}

export class PartnerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PartnerError';
  }
}

export interface DailyCheckIn {
  date: string;
  count: number;
  revenue: number;
}

export interface ActivityBreakdown {
  activityType: string;
  count: number;
  percentage: number;
}

export interface FacilityPerf {
  id: string;
  name: string;
  checkIns: number;
  revenue: number;
}

export interface PartnerAnalytics {
  period: { start: string; end: string; days: number };
  dailyCheckIns: DailyCheckIn[];
  activityBreakdown: ActivityBreakdown[];
  facilities: FacilityPerf[];
  trends: { checkInsChange: number; revenueChange: number };
}

export interface PartnerFacilityCreateInput {
  name: string;
  address: string;
  latitude: number;
  longitude: number;
  description?: string;
  equipment?: EquipmentType[];
  amenities?: AmenityType[];
  superficie?: number;
  openingHours?: Record<string, unknown>;
  geofencingRadius?: number;
}

export interface PartnerService {
  getDashboard(partnerId: string, days?: number): Promise<PartnerDashboard>;
  getAnalytics(partnerId: string, days?: number): Promise<PartnerAnalytics>;
  exportPayoutsCsv(partnerId: string): Promise<string>;
  listSlots(partnerId: string, facilityId?: string): Promise<PartnerSlotListItem[]>;
  createSlot(partnerId: string, input: PartnerSlotInput): Promise<PartnerSlotListItem>;
  updateSlot(
    partnerId: string,
    slotId: string,
    input: PartnerSlotUpdateInput
  ): Promise<PartnerSlotListItem>;
  cancelSlot(partnerId: string, slotId: string): Promise<void>;
  listCheckIns(partnerId: string, facilityId?: string): Promise<PartnerCheckInItem[]>;
  listPayouts(partnerId: string): Promise<PartnerPayoutItem[]>;
  listFacilities(partnerId: string): Promise<PartnerFacility[]>;
  createFacility(partnerId: string, input: PartnerFacilityCreateInput): Promise<PartnerFacility>;
  updateFacility(
    partnerId: string,
    facilityId: string,
    input: PartnerFacilityUpdateInput
  ): Promise<PartnerFacility>;
  sendPush(partnerId: string, input: PartnerPushInput): Promise<{ sent: number }>;
}

export function createPartnerService(
  prisma: PrismaClient,
  sendPushNotification: (
    tokens: string[],
    title: string,
    body: string,
    data?: Record<string, unknown>
  ) => Promise<void>
): PartnerService {
  async function assertOwnsFacility(partnerId: string, facilityId: string) {
    const facility = await prisma.facility.findFirst({
      where: { id: facilityId, partnerId },
      select: { id: true },
    });
    if (!facility) {
      throw new PartnerError('Salle introuvable ou non autorisée.');
    }
  }

  return {
    async getDashboard(partnerId, days = 30) {
      const end = new Date();
      const start = new Date();
      start.setDate(end.getDate() - days);
      start.setHours(0, 0, 0, 0);

      const facilities = await prisma.facility.findMany({
        where: { partnerId },
        select: {
          id: true,
          name: true,
          slots: {
            select: {
              capacity: true,
              startAt: true,
              status: true,
              // Only fetch bookings within the requested period with minimal fields
              bookings: {
                where: { createdAt: { gte: start, lte: end } },
                select: {
                  status: true,
                  userId: true,
                  creditsDeducted: true,
                  netGymPayableMad: true,
                },
              },
            },
          },
        },
      });

      const now = new Date();
      const metrics: PartnerDashboardMetric[] = facilities.map(facility => {
        const periodBookings = facility.slots.flatMap(s => s.bookings);
        const checkedIn = periodBookings.filter(b => b.status === 'CHECKED_IN');
        const noShows = periodBookings.filter(b => b.status === 'NO_SHOW');
        const uniqueUsers = new Set(checkedIn.map(b => b.userId));

        const totalCapacity = facility.slots.reduce((sum, s) => sum + s.capacity, 0);
        const totalBookingsCount = periodBookings.filter(b => b.status !== 'CANCELLED').length;
        const fillRate =
          totalCapacity > 0 ? Math.round((totalBookingsCount / totalCapacity) * 100) : 0;

        const upcomingSlots = facility.slots.filter(
          s => s.status !== 'CANCELLED' && new Date(s.startAt) > now
        ).length;

        return {
          facilityId: facility.id,
          facilityName: facility.name,
          revenueCredits: checkedIn.reduce((sum, b) => sum + b.creditsDeducted, 0),
          netRevenueMad: checkedIn.reduce((sum, b) => sum + b.netGymPayableMad, 0),
          checkedInBookings: checkedIn.length,
          totalBookings: totalBookingsCount,
          fillRate,
          noShows: noShows.length,
          activeMembers: uniqueUsers.size,
          upcomingSlots,
        };
      });

      return {
        periodStart: start.toISOString(),
        periodEnd: end.toISOString(),
        metrics,
      };
    },

    async getAnalytics(partnerId, days = 30) {
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      const start = new Date();
      start.setDate(end.getDate() - days + 1);
      start.setHours(0, 0, 0, 0);

      // Previous period for trend comparison
      const prevEnd = new Date(start);
      prevEnd.setMilliseconds(-1);
      const prevStart = new Date(prevEnd);
      prevStart.setDate(prevEnd.getDate() - days + 1);
      prevStart.setHours(0, 0, 0, 0);

      const bookings = await prisma.booking.findMany({
        where: {
          status: 'CHECKED_IN',
          checkedInAt: { gte: prevStart, lte: end },
          slot: { facility: { partnerId } },
        },
        include: {
          slot: {
            select: {
              activityType: true,
              facility: { select: { id: true, name: true } },
            },
          },
        },
      });

      const current = bookings.filter(b => b.checkedInAt! >= start && b.checkedInAt! <= end);
      const previous = bookings.filter(b => b.checkedInAt! >= prevStart && b.checkedInAt! < start);

      // Daily check-ins — fill all days with 0 if no data
      const dailyMap = new Map<string, { count: number; revenue: number }>();
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        dailyMap.set(d.toISOString().slice(0, 10), { count: 0, revenue: 0 });
      }
      for (const b of current) {
        const key = b.checkedInAt!.toISOString().slice(0, 10);
        const entry = dailyMap.get(key) ?? { count: 0, revenue: 0 };
        entry.count += 1;
        entry.revenue += b.creditsDeducted;
        dailyMap.set(key, entry);
      }
      const dailyCheckIns: DailyCheckIn[] = Array.from(dailyMap.entries()).map(
        ([date, { count, revenue }]) => ({ date, count, revenue })
      );

      // Activity breakdown
      const activityCount = new Map<string, number>();
      for (const b of current) {
        const a = b.slot.activityType;
        activityCount.set(a, (activityCount.get(a) ?? 0) + 1);
      }
      const total = current.length;
      const activityBreakdown: ActivityBreakdown[] = Array.from(activityCount.entries())
        .map(([activityType, count]) => ({
          activityType,
          count,
          percentage: total > 0 ? Math.round((count / total) * 100) : 0,
        }))
        .sort((a, b) => b.count - a.count);

      // Per-facility performance
      const facilityMap = new Map<string, FacilityPerf>();
      for (const b of current) {
        const { id, name } = b.slot.facility;
        const entry = facilityMap.get(id) ?? { id, name, checkIns: 0, revenue: 0 };
        entry.checkIns += 1;
        entry.revenue += b.creditsDeducted;
        facilityMap.set(id, entry);
      }
      const facilities = Array.from(facilityMap.values()).sort((a, b) => b.checkIns - a.checkIns);

      // Trends vs previous period
      const prevCheckIns = previous.length;
      const prevRevenue = previous.reduce((s, b) => s + b.creditsDeducted, 0);
      const curCheckIns = current.length;
      const curRevenue = current.reduce((s, b) => s + b.creditsDeducted, 0);
      const pct = (cur: number, prev: number) =>
        prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 100);

      return {
        period: { start: start.toISOString(), end: end.toISOString(), days },
        dailyCheckIns,
        activityBreakdown,
        facilities,
        trends: {
          checkInsChange: pct(curCheckIns, prevCheckIns),
          revenueChange: pct(curRevenue, prevRevenue),
        },
      };
    },

    async exportPayoutsCsv(partnerId) {
      const payouts = await prisma.gymPayable.findMany({
        where: { partnerId, status: { in: ['ELIGIBLE', 'IN_BATCH', 'PAID'] } },
        include: {
          facility: { select: { name: true } },
          booking: {
            include: {
              user: { select: { firstName: true, lastName: true, email: true } },
              slot: { select: { activityType: true, startAt: true } },
            },
          },
        },
        orderBy: { eligibleAt: 'desc' },
      });

      const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
      const header = [
        'Salle',
        'Activité',
        'Date séance',
        'Membre',
        'Email',
        'Brut MAD',
        'Commission MAD',
        'Net MAD',
        'Statut',
      ].join(',');
      const rows = payouts.map(b =>
        [
          escape(b.facility.name),
          escape(b.booking.slot.activityType),
          escape(b.booking.slot.startAt.toISOString().slice(0, 10)),
          escape(`${b.booking.user.firstName ?? ''} ${b.booking.user.lastName ?? ''}`.trim()),
          escape(b.booking.user.email),
          String(b.grossAmountMad),
          String(b.commissionMad),
          String(b.netAmountMad),
          escape(b.status),
        ].join(',')
      );

      return [header, ...rows].join('\r\n');
    },

    async listSlots(partnerId, facilityId) {
      const where: { facility: { partnerId: string }; facilityId?: string } = {
        facility: { partnerId },
      };
      if (facilityId) {
        where.facilityId = facilityId;
      }

      const slots = await prisma.timeSlot.findMany({
        where,
        include: { facility: { select: { name: true } } },
        orderBy: { startAt: 'asc' },
      });

      return slots.map(slot => ({
        id: slot.id,
        facilityId: slot.facilityId,
        facilityName: slot.facility.name,
        activityType: slot.activityType,
        startAt: slot.startAt.toISOString(),
        endAt: slot.endAt.toISOString(),
        capacity: slot.capacity,
        currentBookings: slot.currentBookings,
        creditCost: slot.creditCost,
        gymPayoutMad: slot.gymPayoutMad,
        cancellationWindowHours: slot.cancellationWindowHours,
        status: slot.status,
      }));
    },

    async createSlot(partnerId, input) {
      await assertOwnsFacility(partnerId, input.facilityId);

      const startAt = new Date(input.startAt);
      const endAt = new Date(input.endAt);

      if (startAt >= endAt) {
        throw new PartnerError('La date de fin doit être postérieure à la date de début.');
      }

      if (startAt < new Date()) {
        throw new PartnerError('Impossible de créer un créneau dans le passé.');
      }

      if (input.capacity <= 0 || input.creditCost <= 0) {
        throw new PartnerError('La capacité et le coût en crédits doivent être positifs.');
      }

      const slot = await prisma.timeSlot.create({
        data: {
          facilityId: input.facilityId,
          activityType: input.activityType,
          startAt,
          endAt,
          capacity: input.capacity,
          creditCost: input.creditCost,
          gymPayoutMad: input.gymPayoutMad,
          cancellationWindowHours: input.cancellationWindowHours,
        },
        include: { facility: { select: { name: true } } },
      });

      return {
        id: slot.id,
        facilityId: slot.facilityId,
        facilityName: slot.facility.name,
        activityType: slot.activityType,
        startAt: slot.startAt.toISOString(),
        endAt: slot.endAt.toISOString(),
        capacity: slot.capacity,
        currentBookings: slot.currentBookings,
        creditCost: slot.creditCost,
        gymPayoutMad: slot.gymPayoutMad,
        cancellationWindowHours: slot.cancellationWindowHours,
        status: slot.status,
      };
    },

    async updateSlot(partnerId, slotId, input) {
      const existing = await prisma.timeSlot.findFirst({
        where: { id: slotId, facility: { partnerId } },
        include: { facility: { select: { name: true } }, bookings: true },
      });

      if (!existing) {
        throw new PartnerError('Créneau introuvable ou non autorisé.');
      }

      if (existing.status === 'CANCELLED') {
        throw new PartnerError('Impossible de modifier un créneau annulé.');
      }

      if (input.status === 'CANCELLED') {
        throw new PartnerError('Utilisez la route DELETE pour annuler un créneau.');
      }

      const startAt = input.startAt ? new Date(input.startAt) : existing.startAt;
      const endAt = input.endAt ? new Date(input.endAt) : existing.endAt;

      if (startAt >= endAt) {
        throw new PartnerError('La date de fin doit être postérieure à la date de début.');
      }

      if (input.capacity !== undefined && input.capacity < existing.currentBookings) {
        throw new PartnerError(
          'La capacité ne peut pas être inférieure au nombre de réservations existantes.'
        );
      }

      const updated = await prisma.timeSlot.update({
        where: { id: slotId },
        data: {
          activityType: input.activityType,
          startAt,
          endAt,
          capacity: input.capacity,
          creditCost: input.creditCost,
          gymPayoutMad: input.gymPayoutMad,
          cancellationWindowHours: input.cancellationWindowHours,
          status: input.status,
        },
        include: { facility: { select: { name: true } } },
      });

      return {
        id: updated.id,
        facilityId: updated.facilityId,
        facilityName: updated.facility.name,
        activityType: updated.activityType,
        startAt: updated.startAt.toISOString(),
        endAt: updated.endAt.toISOString(),
        capacity: updated.capacity,
        currentBookings: updated.currentBookings,
        creditCost: updated.creditCost,
        gymPayoutMad: updated.gymPayoutMad,
        cancellationWindowHours: updated.cancellationWindowHours,
        status: updated.status,
      };
    },

    async cancelSlot(partnerId, slotId) {
      const existing = await prisma.timeSlot.findFirst({
        where: { id: slotId, facility: { partnerId } },
        include: { bookings: { where: { status: { not: 'CANCELLED' } } } },
      });

      if (!existing) {
        throw new PartnerError('Créneau introuvable ou non autorisé.');
      }

      await prisma.$transaction(async tx => {
        await tx.timeSlot.update({
          where: { id: slotId },
          data: { status: 'CANCELLED' },
        });

        for (const booking of existing.bookings) {
          await tx.booking.update({
            where: { id: booking.id },
            data: { status: 'CANCELLED' },
          });

          const wallet = await tx.wallet.findUnique({ where: { userId: booking.userId } });
          if (wallet && booking.creditsDeducted > 0) {
            const attributed =
              booking.employerCreditsDeducted +
              booking.employeeCreditsDeducted +
              booking.promotionalCreditsDeducted;
            const employeeRefund =
              booking.employeeCreditsDeducted + Math.max(0, booking.creditsDeducted - attributed);
            await tx.wallet.update({
              where: { id: wallet.id },
              data: {
                balance: { increment: booking.creditsDeducted },
                employerBalance: { increment: booking.employerCreditsDeducted },
                employeeBalance: { increment: employeeRefund },
                promotionalBalance: { increment: booking.promotionalCreditsDeducted },
              },
            });
            const refunds = [
              { source: 'EMPLOYER' as const, amount: booking.employerCreditsDeducted },
              { source: 'EMPLOYEE' as const, amount: employeeRefund },
              { source: 'PROMOTIONAL' as const, amount: booking.promotionalCreditsDeducted },
            ].filter(item => item.amount > 0);
            await tx.transaction.createMany({
              data: refunds.map(item => ({
                walletId: wallet.id,
                type: 'REFUND',
                amount: item.amount,
                currency: 'MAD',
                bookingId: booking.id,
                organizationId: booking.organizationId,
                fundingSource: item.source,
              })),
            });
          }
          await tx.gymPayable.updateMany({
            where: { bookingId: booking.id, status: { in: ['PENDING', 'ELIGIBLE'] } },
            data: { status: 'CANCELLED' },
          });
        }
      });
    },

    async listCheckIns(partnerId, facilityId) {
      const where: {
        slot: { facility: { partnerId: string }; facilityId?: string };
        status: BookingStatus;
      } = {
        slot: { facility: { partnerId } },
        status: 'CHECKED_IN',
      };

      if (facilityId) {
        where.slot.facilityId = facilityId;
      }

      const bookings = await prisma.booking.findMany({
        where,
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          slot: { select: { facility: { select: { id: true, name: true } }, activityType: true } },
        },
        orderBy: { checkedInAt: 'desc' },
      });

      return bookings.map(b => ({
        id: b.id,
        user: b.user,
        facility: b.slot.facility,
        activityType: b.slot.activityType,
        checkedInAt: b.checkedInAt!.toISOString(),
        creditsDeducted: b.creditsDeducted,
      }));
    },

    async listPayouts(partnerId) {
      const payables = await prisma.gymPayable.findMany({
        where: { partnerId, status: { in: ['PENDING', 'ELIGIBLE', 'IN_BATCH', 'PAID'] } },
        include: { facility: { select: { id: true, name: true } } },
      });

      const map = new Map<string, PartnerPayoutItem>();
      for (const payable of payables) {
        const facility = payable.facility;
        const entry = map.get(facility.id) ?? {
          facilityId: facility.id,
          facilityName: facility.name,
          totalCredits: 0,
          checkedInBookings: 0,
          grossMad: 0,
          commissionMad: 0,
          netMad: 0,
          paidMad: 0,
          forecastMad: 0,
          paidBookings: 0,
          forecastBookings: 0,
        };
        entry.totalCredits += payable.netAmountMad;
        entry.checkedInBookings += 1;
        entry.grossMad += payable.grossAmountMad;
        entry.commissionMad += payable.commissionMad;
        entry.netMad += payable.netAmountMad;
        if (payable.status === 'PAID') {
          entry.paidMad += payable.netAmountMad;
          entry.paidBookings += 1;
        } else {
          entry.forecastMad += payable.netAmountMad;
          entry.forecastBookings += 1;
        }
        map.set(facility.id, entry);
      }

      return Array.from(map.values()).sort((a, b) => b.totalCredits - a.totalCredits);
    },

    async listFacilities(partnerId) {
      const facilities = await prisma.facility.findMany({
        where: { partnerId },
        orderBy: { createdAt: 'desc' },
      });

      return facilities.map(f => ({
        id: f.id,
        name: f.name,
        description: f.description,
        address: f.address,
        equipment: f.equipment,
        amenities: f.amenities,
        superficie: f.superficie,
        openingHours: (f.openingHours as Record<string, unknown>) ?? {},
        geofencingRadius: f.geofencingRadius,
      }));
    },

    async createFacility(partnerId, input) {
      if (!input.name || !input.address) {
        throw new PartnerError("Le nom et l'adresse sont requis.");
      }

      if (
        input.geofencingRadius !== undefined &&
        (input.geofencingRadius < 10 || input.geofencingRadius > 500)
      ) {
        throw new PartnerError('Le rayon de geofencing doit être compris entre 10 et 500 mètres.');
      }

      const created = await prisma.facility.create({
        data: {
          partnerId,
          name: input.name,
          address: input.address,
          latitude: input.latitude,
          longitude: input.longitude,
          description: input.description,
          equipment: input.equipment ?? [],
          amenities: input.amenities ?? [],
          superficie: input.superficie,
          openingHours: (input.openingHours as Prisma.InputJsonValue | undefined) ?? {},
          geofencingRadius: input.geofencingRadius,
        },
      });

      return {
        id: created.id,
        name: created.name,
        description: created.description,
        address: created.address,
        equipment: created.equipment,
        amenities: created.amenities,
        superficie: created.superficie,
        openingHours: (created.openingHours as Record<string, unknown>) ?? {},
        geofencingRadius: created.geofencingRadius,
      };
    },

    async updateFacility(partnerId, facilityId, input) {
      await assertOwnsFacility(partnerId, facilityId);

      if (
        input.geofencingRadius !== undefined &&
        (input.geofencingRadius < 10 || input.geofencingRadius > 500)
      ) {
        throw new PartnerError('Le rayon de geofencing doit être compris entre 10 et 500 mètres.');
      }

      const updated = await prisma.facility.update({
        where: { id: facilityId },
        data: {
          name: input.name,
          description: input.description,
          address: input.address,
          equipment: input.equipment,
          amenities: input.amenities,
          superficie: input.superficie,
          openingHours: input.openingHours as Prisma.InputJsonValue | undefined,
          geofencingRadius: input.geofencingRadius,
        },
      });

      return {
        id: updated.id,
        name: updated.name,
        description: updated.description,
        address: updated.address,
        equipment: updated.equipment,
        amenities: updated.amenities,
        superficie: updated.superficie,
        openingHours: (updated.openingHours as Record<string, unknown>) ?? {},
        geofencingRadius: updated.geofencingRadius,
      };
    },

    async sendPush(partnerId, input) {
      if (input.facilityId) {
        await assertOwnsFacility(partnerId, input.facilityId);
      }

      const where: Prisma.DeviceWhereInput = {
        pushToken: { not: null },
      };

      if (input.facilityId) {
        where.user = {
          bookings: {
            some: {
              slot: { facilityId: input.facilityId },
            },
          },
        };
      } else {
        where.user = {
          bookings: {
            some: {
              slot: { facility: { partnerId } },
            },
          },
        };
      }

      const devices = await prisma.device.findMany({
        where,
        select: { pushToken: true },
        distinct: ['pushToken'],
      });

      const tokens = devices.map(d => d.pushToken!).filter(Boolean);

      if (tokens.length > 0) {
        await sendPushNotification(tokens, input.title, input.body, input.data);
      }

      return { sent: tokens.length };
    },
  };
}
