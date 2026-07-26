import crypto from 'crypto';
import { type PrismaClient, type RegistrationStatus } from '@prisma/client';
import type { Server as SocketServer } from 'socket.io';
import type { CmiService } from './cmi.js';
import { emitPlacesUpdate } from './event.js';
import { getEventReminderQueue } from '../lib/queue.js';

export class RegistrationError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT' | 'FULL' | 'INVALID' = 'INVALID'
  ) {
    super(message);
    this.name = 'RegistrationError';
  }
}

export interface RegisterInput {
  formAnswers?: Record<string, unknown>;
}

export interface UpdateRegistrationInput {
  status?: RegistrationStatus;
  bibNumber?: string;
  waveGroup?: string;
  medicalDocUrl?: string;
}

function formatRegistration(reg: {
  id: string;
  eventId: string;
  userId: string;
  status: RegistrationStatus;
  formAnswers: unknown;
  medicalDocUrl: string | null;
  bibNumber: string | null;
  waveGroup: string | null;
  cmiOrderId: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: reg.id,
    eventId: reg.eventId,
    userId: reg.userId,
    status: reg.status,
    formAnswers: reg.formAnswers,
    medicalDocUrl: reg.medicalDocUrl,
    bibNumber: reg.bibNumber,
    waveGroup: reg.waveGroup,
    cmiOrderId: reg.cmiOrderId,
    createdAt: reg.createdAt,
    updatedAt: reg.updatedAt,
  };
}

async function scheduleEventReminders(
  registrationId: string,
  eventId: string,
  userId: string,
  startAt: Date
) {
  const queue = getEventReminderQueue();
  if (!queue) return;

  const now = Date.now();
  const j7 = startAt.getTime() - 7 * 24 * 60 * 60 * 1000;
  const j1 = startAt.getTime() - 24 * 60 * 60 * 1000;
  const jourJ = startAt.getTime() - 2 * 60 * 60 * 1000;

  const jobs: Array<{ type: 'J7' | 'J1' | 'JOUR_J'; at: number }> = [
    { type: 'J7', at: j7 },
    { type: 'J1', at: j1 },
    { type: 'JOUR_J', at: jourJ },
  ];

  for (const { type, at } of jobs) {
    const delay = at - now;
    if (delay > 0) {
      await queue.add(
        'reminder',
        { registrationId, eventId, userId, type },
        { delay, removeOnComplete: true, removeOnFail: true }
      );
    }
  }
}

export function createRegistrationService(
  prisma: PrismaClient,
  cmi: CmiService,
  io: SocketServer | null
) {
  async function register(userId: string, eventId: string, input: RegisterInput) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new RegistrationError('Événement introuvable.', 'NOT_FOUND');
    if (event.status === 'CANCELLED') {
      throw new RegistrationError('Cet événement est annulé.', 'INVALID');
    }
    if (event.status === 'COMPLETED') {
      throw new RegistrationError('Cet événement est terminé.', 'INVALID');
    }
    if (event.status === 'DRAFT') {
      throw new RegistrationError("Cet événement n'est pas encore publié.", 'INVALID');
    }

    // Duplicate check
    const existing = await prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (existing) {
      throw new RegistrationError('Vous êtes déjà inscrit à cet événement.', 'CONFLICT');
    }

    const isFull = event.registeredCount >= event.capacity;

    // Waitlist path
    if (isFull) {
      const reg = await prisma.eventRegistration.create({
        data: {
          eventId,
          userId,
          status: 'WAITLISTED',
          formAnswers: (input.formAnswers ?? {}) as object,
        },
      });
      return { registration: formatRegistration(reg), paymentUrl: null };
    }

    // Determine initial status
    let initialStatus: RegistrationStatus;
    let paymentUrl: string | null = null;
    let cmiOrderId: string | null = null;

    if (event.requiresMedical) {
      initialStatus = 'PENDING_DOCUMENTS';
    } else if (event.price > 0) {
      initialStatus = 'PENDING_PAYMENT';
      cmiOrderId = crypto.randomUUID();
      paymentUrl = cmi.getPaymentUrl(cmiOrderId);
    } else {
      initialStatus = 'CONFIRMED';
    }

    const willBeFull = event.registeredCount + 1 >= event.capacity;

    const reg = await prisma.$transaction(async tx => {
      const created = await tx.eventRegistration.create({
        data: {
          eventId,
          userId,
          status: initialStatus,
          formAnswers: (input.formAnswers ?? {}) as object,
          cmiOrderId,
        },
      });

      if (cmiOrderId) {
        await tx.paymentOrder.create({
          data: {
            orderId: cmiOrderId,
            userId,
            type: 'EVENT_REGISTRATION',
            amountCentimes: event.price,
            currencyCode: '504',
            eventRegistrationId: created.id,
          },
        });
      }

      if (initialStatus === 'CONFIRMED') {
        await tx.event.update({
          where: { id: eventId },
          data: {
            registeredCount: { increment: 1 },
            ...(willBeFull && { status: 'FULL' }),
          },
        });
      }

      return created;
    });

    if (initialStatus === 'CONFIRMED' && io) {
      emitPlacesUpdate(io, {
        id: eventId,
        capacity: event.capacity,
        registeredCount: event.registeredCount + 1,
        status: willBeFull ? 'FULL' : event.status,
      });
    }

    if (initialStatus === 'CONFIRMED') {
      scheduleEventReminders(reg.id, eventId, userId, event.startAt).catch(() => {});
    }

    return { registration: formatRegistration(reg), paymentUrl };
  }

  async function getUserRegistrations(userId: string) {
    const regs = await prisma.eventRegistration.findMany({
      where: { userId, status: { not: 'CANCELLED' } },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            startAt: true,
            address: true,
            category: true,
            coverPhotoUrl: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return regs.map(r => ({
      ...formatRegistration(r),
      event: r.event,
    }));
  }

  async function getMyRegistration(userId: string, eventId: string) {
    const reg = await prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId, userId } },
    });
    if (!reg) throw new RegistrationError('Inscription introuvable.', 'NOT_FOUND');
    return formatRegistration(reg);
  }

  async function cancelRegistration(userId: string, registrationId: string, isAdmin = false) {
    const reg = await prisma.eventRegistration.findUnique({ where: { id: registrationId } });
    if (!reg) throw new RegistrationError('Inscription introuvable.', 'NOT_FOUND');
    if (!isAdmin && reg.userId !== userId) {
      throw new RegistrationError('Accès refusé.', 'FORBIDDEN');
    }
    if (reg.status === 'CANCELLED') {
      throw new RegistrationError('Cette inscription est déjà annulée.', 'INVALID');
    }

    const wasConfirmed = reg.status === 'CONFIRMED';

    type PromotedReg = { id: string; userId: string; cmiOrderId: string | null } | null;

    const promotedReg: PromotedReg = await prisma.$transaction(async tx => {
      await tx.eventRegistration.update({
        where: { id: registrationId },
        data: { status: 'CANCELLED' },
      });
      const paymentOrder = await tx.paymentOrder.findUnique({
        where: { eventRegistrationId: registrationId },
      });
      if (paymentOrder?.status === 'PAID') {
        await tx.paymentOrder.update({
          where: { id: paymentOrder.id },
          data: {
            status: 'REFUND_PENDING',
            refundReason: "Annulation de l'inscription",
            refundRequestedAt: new Date(),
          },
        });
      } else if (paymentOrder && ['PENDING', 'FAILED'].includes(paymentOrder.status)) {
        await tx.paymentOrder.update({
          where: { id: paymentOrder.id },
          data: {
            status: 'CANCELLED',
            cancellationReason: "Annulation de l'inscription",
            cancelledAt: new Date(),
          },
        });
      }

      if (!wasConfirmed) return null;

      const event = await tx.event.findUnique({ where: { id: reg.eventId } });
      if (!event) return null;

      const newCount = Math.max(0, event.registeredCount - 1);

      // Only reopen the event if it was FULL — preserve ONGOING/COMPLETED/CANCELLED status
      const nextStatus = event.status === 'FULL' ? 'PUBLISHED' : event.status;

      // Promote the oldest waitlisted registration if the event is still active
      if (event.status !== 'CANCELLED' && event.status !== 'COMPLETED') {
        const waitlisted = await tx.eventRegistration.findFirst({
          where: { eventId: reg.eventId, status: 'WAITLISTED' },
          orderBy: { createdAt: 'asc' },
        });

        if (waitlisted) {
          let promotedStatus: RegistrationStatus = 'CONFIRMED';
          let newCmiOrderId: string | null = null;

          if (event.requiresMedical) {
            promotedStatus = 'PENDING_DOCUMENTS';
          } else if (event.price > 0) {
            promotedStatus = 'PENDING_PAYMENT';
            newCmiOrderId = crypto.randomUUID();
          }

          await tx.eventRegistration.update({
            where: { id: waitlisted.id },
            data: { status: promotedStatus, cmiOrderId: newCmiOrderId },
          });
          if (newCmiOrderId) {
            await tx.paymentOrder.create({
              data: {
                orderId: newCmiOrderId,
                userId: waitlisted.userId,
                type: 'EVENT_REGISTRATION',
                amountCentimes: event.price,
                currencyCode: '504',
                eventRegistrationId: waitlisted.id,
              },
            });
          }

          // A CONFIRMED promotion keeps the count steady; pending ones don't increment
          const countAfterPromotion = promotedStatus === 'CONFIRMED' ? newCount + 1 : newCount;
          const updatedEvent = await tx.event.update({
            where: { id: reg.eventId },
            data: { registeredCount: countAfterPromotion, status: nextStatus },
          });

          if (io) {
            emitPlacesUpdate(io, {
              id: reg.eventId,
              capacity: updatedEvent.capacity,
              registeredCount: updatedEvent.registeredCount,
              status: updatedEvent.status,
            });
          }

          return { id: waitlisted.id, userId: waitlisted.userId, cmiOrderId: newCmiOrderId };
        }
      }

      const updatedEvent = await tx.event.update({
        where: { id: reg.eventId },
        data: { registeredCount: newCount, status: nextStatus },
      });

      if (io) {
        emitPlacesUpdate(io, {
          id: reg.eventId,
          capacity: updatedEvent.capacity,
          registeredCount: updatedEvent.registeredCount,
          status: updatedEvent.status,
        });
      }

      return null;
    });

    return promotedReg
      ? {
          promoted: {
            registrationId: promotedReg.id,
            userId: promotedReg.userId,
            paymentUrl: promotedReg.cmiOrderId ? cmi.getPaymentUrl(promotedReg.cmiOrderId) : null,
          },
        }
      : null;
  }

  async function listRegistrations(userId: string, eventId: string, isAdmin: boolean) {
    if (!isAdmin) {
      const event = await prisma.event.findUnique({ where: { id: eventId } });
      if (!event) throw new RegistrationError('Événement introuvable.', 'NOT_FOUND');
      if (event.organizerId !== userId) {
        throw new RegistrationError('Accès refusé.', 'FORBIDDEN');
      }
    }

    const regs = await prisma.eventRegistration.findMany({
      where: { eventId },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true, avatarUrl: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return regs.map(r => ({ ...formatRegistration(r), user: r.user }));
  }

  async function confirmPayment(userId: string, registrationId: string, cmiOrderId: string) {
    const reg = await prisma.eventRegistration.findUnique({
      where: { id: registrationId },
      include: { paymentOrder: true },
    });
    if (!reg) throw new RegistrationError('Inscription introuvable.', 'NOT_FOUND');
    if (reg.userId !== userId) throw new RegistrationError('Accès refusé.', 'FORBIDDEN');
    if (
      reg.cmiOrderId !== cmiOrderId ||
      reg.paymentOrder?.orderId !== cmiOrderId ||
      reg.paymentOrder.status !== 'PAID' ||
      reg.status !== 'CONFIRMED'
    ) {
      throw new RegistrationError(
        "Le paiement n'a pas encore été confirmé par CMI.",
        'INVALID'
      );
    }
    return getMyRegistration(userId, reg.eventId);
  }

  async function updateRegistration(
    userId: string,
    registrationId: string,
    input: UpdateRegistrationInput,
    isAdmin: boolean
  ) {
    const reg = await prisma.eventRegistration.findUnique({ where: { id: registrationId } });
    if (!reg) throw new RegistrationError('Inscription introuvable.', 'NOT_FOUND');

    if (!isAdmin) {
      const event = await prisma.event.findUnique({ where: { id: reg.eventId } });
      if (event?.organizerId !== userId) throw new RegistrationError('Accès refusé.', 'FORBIDDEN');
    }

    const updated = await prisma.eventRegistration.update({
      where: { id: registrationId },
      data: {
        ...(input.status && { status: input.status }),
        ...(input.bibNumber !== undefined && { bibNumber: input.bibNumber }),
        ...(input.waveGroup !== undefined && { waveGroup: input.waveGroup }),
        ...(input.medicalDocUrl !== undefined && { medicalDocUrl: input.medicalDocUrl }),
      },
    });

    return formatRegistration(updated);
  }

  return {
    register,
    getUserRegistrations,
    getMyRegistration,
    cancelRegistration,
    listRegistrations,
    confirmPayment,
    updateRegistration,
  };
}

export type RegistrationService = ReturnType<typeof createRegistrationService>;
