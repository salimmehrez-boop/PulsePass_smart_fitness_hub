import type { PrismaClient, BookingStatus, TimeSlotStatus } from '@prisma/client';
import crypto from 'crypto';

const QR_TTL_SECONDS = 15;
const configuredCommissionRateBps = Number(process.env.DEFAULT_COMMISSION_RATE_BPS ?? 0);
const DEFAULT_COMMISSION_RATE_BPS =
  Number.isInteger(configuredCommissionRateBps) &&
  configuredCommissionRateBps >= 0 &&
  configuredCommissionRateBps <= 10_000
    ? configuredCommissionRateBps
    : 0;

function loadQrSecret(): string {
  const secret = process.env.QR_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('QR_SECRET environment variable must be set in production');
  }
  return 'dev-qr-secret-not-for-production';
}
const qrSecret = loadQrSecret();

function signQrPayload(payload: string): string {
  return crypto.createHmac('sha256', qrSecret).update(payload).digest('hex');
}

function parsePayload(payload: string): { bookingId: string; expiresAt: number; nonce: string } {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new BookingError('Format du pass invalide.');
  }
  const [bookingId, expiresAtStr, nonce] = parts;
  if (!bookingId || !expiresAtStr || !nonce) {
    throw new BookingError('Format du pass invalide.');
  }
  return { bookingId, expiresAt: Number(expiresAtStr), nonce };
}

function verifyQrPayload(payload: string, signature: string): void {
  const expected = signQrPayload(payload);
  const expectedBuf = Buffer.from(expected, 'hex');
  const providedBuf = Buffer.from(signature, 'hex');
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    throw new BookingError('Signature du pass invalide.');
  }
}

export interface BookingResponse {
  id: string;
  status: BookingStatus;
  creditsDeducted: number;
  createdAt: string;
  slot: {
    id: string;
    activityType: string;
    startAt: string;
    endAt: string;
    facility: {
      id: string;
      name: string;
      address: string;
      latitude: number;
      longitude: number;
      geofencingRadius: number;
    };
  };
}

export interface BookingListItem {
  id: string;
  status: BookingStatus;
  creditsDeducted: number;
  checkedInAt: string | null;
  createdAt: string;
  slot: {
    id: string;
    activityType: string;
    startAt: string;
    endAt: string;
    facility: {
      id: string;
      name: string;
      address: string;
      latitude: number;
      longitude: number;
      geofencingRadius: number;
    };
  };
}

export interface BookingInput {
  slotId: string;
}

export interface BookingCheckInResponse {
  id: string;
  userId: string;
  status: BookingStatus;
  checkedInAt: string;
}

export interface AccessPass {
  payload: string;
  signature: string;
  expiresAt: string;
}

export interface CheckInInput {
  payload: string;
  signature: string;
}

export interface BookingService {
  createBooking(userId: string, input: BookingInput): Promise<BookingResponse>;
  listBookings(userId: string): Promise<BookingListItem[]>;
  cancelBooking(userId: string, bookingId: string): Promise<{ creditsRefunded: number }>;
  generateAccessPass(userId: string, bookingId: string): Promise<AccessPass>;
  checkIn(input: CheckInInput): Promise<BookingCheckInResponse>;
}

export function createBookingService(prisma: PrismaClient): BookingService {
  return {
    async createBooking(userId, input) {
      const booking = await prisma.$transaction(
        async tx => {
          const slot = await tx.timeSlot.findUnique({
            where: { id: input.slotId },
            include: { facility: true },
          });

          if (!slot) {
            throw new BookingError('Créneau introuvable.');
          }

          if (slot.status === 'CANCELLED') {
            throw new BookingError('Ce créneau est annulé.');
          }

          if (slot.status !== 'OPEN' || slot.currentBookings >= slot.capacity) {
            throw new BookingError('Ce créneau est complet.');
          }

          if (slot.startAt <= new Date()) {
            throw new BookingError('Ce créneau a déjà commencé.');
          }

          const activeBooking = await tx.booking.findFirst({
            where: {
              userId,
              slotId: slot.id,
              status: { in: ['PENDING', 'CONFIRMED', 'CHECKED_IN'] },
            },
            select: { id: true },
          });
          if (activeBooking) {
            throw new BookingError('Vous avez déjà réservé ce créneau.');
          }

          const wallet = await tx.wallet.findUnique({
            where: { userId },
          });

          if (!wallet || wallet.balance < slot.creditCost) {
            throw new BookingError('Crédits insuffisants.');
          }

          // Wallets created before source attribution are normalized as employee-funded.
          const attributedBalance =
            wallet.employerBalance + wallet.employeeBalance + wallet.promotionalBalance;
          const legacyEmployeeCredits = Math.max(0, wallet.balance - attributedBalance);
          const employeeAvailable = wallet.employeeBalance + legacyEmployeeCredits;
          let remaining = slot.creditCost;
          const promotionalCreditsDeducted = Math.min(wallet.promotionalBalance, remaining);
          remaining -= promotionalCreditsDeducted;
          const employerCreditsDeducted = Math.min(wallet.employerBalance, remaining);
          remaining -= employerCreditsDeducted;
          const employeeCreditsDeducted = Math.min(employeeAvailable, remaining);
          remaining -= employeeCreditsDeducted;
          if (remaining > 0) throw new BookingError('Crédits insuffisants.');

          const now = new Date();
          const membership = await tx.organizationMember.findFirst({
            where: {
              userId,
              status: 'ACTIVE',
              eligibleFrom: { lte: now },
              OR: [{ eligibleUntil: null }, { eligibleUntil: { gt: now } }],
              organization: { status: { in: ['PILOT', 'ACTIVE'] } },
            },
            orderBy: { createdAt: 'asc' },
          });
          if (!membership && process.env.ALLOW_PUBLIC_REGISTRATION !== 'true') {
            throw new BookingError("Une éligibilité d'entreprise active est requise.");
          }

          const cancellationDeadline = new Date(
            slot.startAt.getTime() - slot.cancellationWindowHours * 60 * 60 * 1000
          );
          const gymPayoutMad = slot.gymPayoutMad ?? slot.creditCost;
          const commissionRateBps = slot.commissionRateBps || DEFAULT_COMMISSION_RATE_BPS;
          const commissionMad = Math.round((gymPayoutMad * commissionRateBps) / 10_000);
          const netGymPayableMad = gymPayoutMad - commissionMad;

          const nextStatus: TimeSlotStatus =
            slot.currentBookings + 1 >= slot.capacity ? 'FULL' : 'OPEN';

          const updatedSlot = await tx.timeSlot.update({
            where: { id: slot.id },
            data: {
              currentBookings: { increment: 1 },
              status: nextStatus,
            },
          });

          await tx.wallet.update({
            where: { id: wallet.id },
            data: {
              balance: { decrement: slot.creditCost },
              employeeBalance: {
                increment: legacyEmployeeCredits - employeeCreditsDeducted,
              },
              employerBalance: { decrement: employerCreditsDeducted },
              promotionalBalance: { decrement: promotionalCreditsDeducted },
            },
          });

          const qrToken = crypto.randomBytes(32).toString('hex');

          const newBooking = await tx.booking.create({
            data: {
              userId,
              slotId: slot.id,
              status: 'CONFIRMED',
              creditsDeducted: slot.creditCost,
              qrToken,
              organizationId: membership?.organizationId,
              cancellationDeadline,
              gymPayoutMad,
              commissionRateBps,
              commissionMad,
              netGymPayableMad,
              employerCreditsDeducted,
              employeeCreditsDeducted,
              promotionalCreditsDeducted,
            },
            include: {
              slot: {
                include: {
                  facility: {
                    select: {
                      id: true,
                      name: true,
                      address: true,
                      latitude: true,
                      longitude: true,
                      geofencingRadius: true,
                    },
                  },
                },
              },
            },
          });

          const deductions = [
            { source: 'PROMOTIONAL' as const, amount: promotionalCreditsDeducted },
            { source: 'EMPLOYER' as const, amount: employerCreditsDeducted },
            { source: 'EMPLOYEE' as const, amount: employeeCreditsDeducted },
          ].filter(item => item.amount > 0);
          await tx.transaction.createMany({
            data: deductions.map(item => ({
              walletId: wallet.id,
              bookingId: newBooking.id,
              organizationId: membership?.organizationId,
              type: 'DEBIT' as const,
              amount: item.amount,
              currency: 'MAD',
              fundingSource: item.source,
            })),
          });
          await tx.gymPayable.create({
            data: {
              bookingId: newBooking.id,
              partnerId: slot.facility.partnerId,
              facilityId: slot.facilityId,
              grossAmountMad: gymPayoutMad,
              commissionMad,
              netAmountMad: netGymPayableMad,
              eligibleAt: slot.endAt,
            },
          });

          return { booking: newBooking, updatedSlot };
        },
        { isolationLevel: 'Serializable' }
      );

      return {
        id: booking.booking.id,
        status: booking.booking.status,
        creditsDeducted: booking.booking.creditsDeducted,
        createdAt: booking.booking.createdAt.toISOString(),
        slot: {
          id: booking.booking.slot.id,
          activityType: booking.booking.slot.activityType,
          startAt: booking.booking.slot.startAt.toISOString(),
          endAt: booking.booking.slot.endAt.toISOString(),
          facility: booking.booking.slot.facility,
        },
      };
    },

    async listBookings(userId) {
      const bookings = await prisma.booking.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        include: {
          slot: {
            include: {
              facility: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                  latitude: true,
                  longitude: true,
                  geofencingRadius: true,
                },
              },
            },
          },
        },
      });

      return bookings.map(b => ({
        id: b.id,
        status: b.status,
        creditsDeducted: b.creditsDeducted,
        checkedInAt: b.checkedInAt?.toISOString() ?? null,
        createdAt: b.createdAt.toISOString(),
        slot: {
          id: b.slot.id,
          activityType: b.slot.activityType,
          startAt: b.slot.startAt.toISOString(),
          endAt: b.slot.endAt.toISOString(),
          facility: b.slot.facility,
        },
      }));
    },

    async cancelBooking(userId, bookingId) {
      return prisma.$transaction(async tx => {
        const booking = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { slot: true },
        });

        if (!booking) {
          throw new BookingError('Réservation introuvable.');
        }

        if (booking.userId !== userId) {
          throw new BookingError('Cette réservation ne vous appartient pas.');
        }

        if (booking.status === 'CANCELLED') {
          throw new BookingError('Cette réservation est déjà annulée.');
        }

        if (booking.status === 'CHECKED_IN') {
          throw new BookingError("Impossible d'annuler après le check-in.");
        }

        if (new Date(booking.slot.startAt) <= new Date()) {
          throw new BookingError("Impossible d'annuler un créneau déjà commencé.");
        }

        await tx.booking.update({
          where: { id: bookingId },
          data: { status: 'CANCELLED' },
        });

        const slotNextStatus = booking.slot.status === 'FULL' ? 'OPEN' : booking.slot.status;
        await tx.timeSlot.update({
          where: { id: booking.slotId },
          data: {
            currentBookings: { decrement: 1 },
            status: slotNextStatus,
          },
        });

        const refundEligible =
          !booking.cancellationDeadline || new Date() <= booking.cancellationDeadline;
        const wallet = await tx.wallet.findUnique({ where: { userId } });
        if (wallet && booking.creditsDeducted > 0 && refundEligible) {
          await tx.wallet.update({
            where: { id: wallet.id },
            data: {
              balance: { increment: booking.creditsDeducted },
              employerBalance: { increment: booking.employerCreditsDeducted },
              employeeBalance: { increment: booking.employeeCreditsDeducted },
              promotionalBalance: { increment: booking.promotionalCreditsDeducted },
            },
          });
          const refunds = [
            { source: 'EMPLOYER' as const, amount: booking.employerCreditsDeducted },
            { source: 'EMPLOYEE' as const, amount: booking.employeeCreditsDeducted },
            { source: 'PROMOTIONAL' as const, amount: booking.promotionalCreditsDeducted },
          ].filter(item => item.amount > 0);
          await tx.transaction.createMany({
            data: refunds.map(item => ({
              walletId: wallet.id,
              bookingId: booking.id,
              organizationId: booking.organizationId,
              type: 'REFUND' as const,
              amount: item.amount,
              currency: 'MAD',
              fundingSource: item.source,
            })),
          });
        }

        if (refundEligible) {
          await tx.gymPayable.updateMany({
            where: { bookingId, status: { in: ['PENDING', 'ELIGIBLE'] } },
            data: { status: 'CANCELLED' },
          });
        }

        return { creditsRefunded: refundEligible ? booking.creditsDeducted : 0 };
      });
    },

    async generateAccessPass(userId, bookingId) {
      const booking = await prisma.booking.findUnique({
        where: { id: bookingId },
        include: { slot: true },
      });

      if (!booking || booking.userId !== userId) {
        throw new BookingError('Réservation introuvable.');
      }

      if (booking.status === 'CANCELLED') {
        throw new BookingError('Cette réservation est annulée.');
      }

      if (booking.status === 'CHECKED_IN') {
        throw new BookingError('Cette réservation est déjà validée.');
      }

      if (booking.slot.status === 'CANCELLED') {
        throw new BookingError('Le créneau est annulé.');
      }

      const now = Date.now();
      const expiresAt = now + QR_TTL_SECONDS * 1000;
      const nonce = crypto.randomBytes(8).toString('hex');
      const payload = `${booking.id}:${expiresAt}:${nonce}`;
      const signature = signQrPayload(payload);

      return { payload, signature, expiresAt: new Date(expiresAt).toISOString() };
    },

    async checkIn(input) {
      const { bookingId, expiresAt } = parsePayload(input.payload);
      verifyQrPayload(input.payload, input.signature);

      if (Date.now() > expiresAt) {
        throw new BookingError('Ce pass a expiré.');
      }

      const booking = await prisma.$transaction(async tx => {
        const existing = await tx.booking.findUnique({
          where: { id: bookingId },
          include: { slot: true },
        });

        if (!existing) {
          throw new BookingError('Réservation introuvable.');
        }

        if (existing.status === 'CANCELLED') {
          throw new BookingError('Cette réservation est annulée.');
        }

        if (existing.status === 'CHECKED_IN') {
          throw new BookingError('Cette réservation est déjà validée.');
        }

        if (existing.slot.status === 'CANCELLED') {
          throw new BookingError('Le créneau est annulé.');
        }

        const now = new Date();
        const updated = await tx.booking.update({
          where: { id: existing.id },
          data: {
            status: 'CHECKED_IN',
            checkedInAt: now,
          },
        });

        return updated;
      });

      return {
        id: booking.id,
        userId: booking.userId,
        status: booking.status,
        checkedInAt: booking.checkedInAt!.toISOString(),
      };
    },
  };
}

export class BookingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BookingError';
  }
}
