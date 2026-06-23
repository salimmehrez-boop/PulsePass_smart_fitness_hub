import type { PrismaClient } from '@prisma/client';
import type { MessageService } from './message.js';

export class CarpoolError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT'
  ) {
    super(message);
    this.name = 'CarpoolError';
  }
}

async function assertConfirmedOrOrganizer(
  prisma: PrismaClient,
  userId: string,
  eventId: string
): Promise<void> {
  const event = await prisma.event.findUnique({
    where: { id: eventId },
    select: { organizerId: true },
  });
  if (!event) throw new CarpoolError('Événement introuvable.', 'NOT_FOUND');
  if (event.organizerId === userId) return;

  const reg = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId, userId } },
    select: { status: true },
  });
  if (!reg || reg.status !== 'CONFIRMED') {
    throw new CarpoolError(
      'Seuls les participants confirmés peuvent proposer ou voir des covoiturages.',
      'FORBIDDEN'
    );
  }
}

function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface CarpoolOfferInput {
  departureCity: string;
  departureAt: string;
  seats: number;
  acceptsBike?: boolean;
  departureLatitude?: number;
  departureLongitude?: number;
}

export interface CarpoolListOptions {
  passengerLat?: number;
  passengerLng?: number;
  maxDistanceKm?: number;
}

export function createCarpoolService(prisma: PrismaClient, messageService?: MessageService) {
  async function listOffers(eventId: string, userId: string, options: CarpoolListOptions = {}) {
    await assertConfirmedOrOrganizer(prisma, userId, eventId);

    const offers = await prisma.carpoolOffer.findMany({
      where: { eventId },
      orderBy: { departureAt: 'asc' },
      include: {
        driver: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
    });

    const withDistance = offers.map(offer => {
      const distanceKm =
        options.passengerLat !== undefined &&
        options.passengerLng !== undefined &&
        offer.departureLatitude !== null &&
        offer.departureLongitude !== null
          ? Math.round(
              haversineDistanceKm(
                options.passengerLat,
                options.passengerLng,
                offer.departureLatitude,
                offer.departureLongitude
              ) * 10
            ) / 10
          : null;
      return { ...offer, distanceKm };
    });

    const filtered =
      options.maxDistanceKm !== undefined &&
      options.passengerLat !== undefined &&
      options.passengerLng !== undefined
        ? withDistance.filter(
            offer => offer.distanceKm === null || offer.distanceKm <= options.maxDistanceKm!
          )
        : withDistance;

    return filtered.sort((a, b) => {
      if (a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (a.distanceKm !== null) return -1;
      if (b.distanceKm !== null) return 1;
      return new Date(a.departureAt).getTime() - new Date(b.departureAt).getTime();
    });
  }

  async function createOffer(driverId: string, eventId: string, input: CarpoolOfferInput) {
    await assertConfirmedOrOrganizer(prisma, driverId, eventId);

    if (input.seats < 1 || input.seats > 8) {
      throw new CarpoolError('Le nombre de places doit être entre 1 et 8.', 'CONFLICT');
    }

    return prisma.carpoolOffer.create({
      data: {
        eventId,
        driverId,
        departureCity: input.departureCity.trim(),
        departureAt: new Date(input.departureAt),
        seats: input.seats,
        acceptsBike: input.acceptsBike ?? false,
        departureLatitude: input.departureLatitude,
        departureLongitude: input.departureLongitude,
      },
      include: {
        driver: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
      },
    });
  }

  async function deleteOffer(userId: string, offerId: string, isAdmin: boolean) {
    const offer = await prisma.carpoolOffer.findUnique({
      where: { id: offerId },
      select: { driverId: true },
    });
    if (!offer) throw new CarpoolError('Offre introuvable.', 'NOT_FOUND');
    if (!isAdmin && offer.driverId !== userId) {
      throw new CarpoolError('Vous ne pouvez supprimer que vos propres offres.', 'FORBIDDEN');
    }

    await prisma.carpoolOffer.delete({ where: { id: offerId } });
  }

  async function contactOffer(
    passengerId: string,
    offerId: string,
    message?: string
  ): Promise<{ conversationId: string }> {
    const offer = await prisma.carpoolOffer.findUnique({
      where: { id: offerId },
      include: {
        driver: { select: { id: true, firstName: true } },
        event: { select: { title: true } },
      },
    });
    if (!offer) throw new CarpoolError('Offre introuvable.', 'NOT_FOUND');
    if (offer.driverId === passengerId) {
      throw new CarpoolError('Vous ne pouvez pas contacter votre propre offre.', 'CONFLICT');
    }

    await assertConfirmedOrOrganizer(prisma, passengerId, offer.eventId);

    if (!messageService) {
      throw new CarpoolError('Service de messagerie indisponible.', 'CONFLICT');
    }

    const content =
      message?.trim() ||
      `Bonjour ${offer.driver.firstName ?? ''}, je suis intéressé par votre offre de covoiturage pour "${offer.event.title}".`;

    const sent = await messageService.sendMessage(passengerId, offer.driverId, content);

    return { conversationId: sent.conversationId };
  }

  return { listOffers, createOffer, deleteOffer, contactOffer };
}

export type CarpoolService = ReturnType<typeof createCarpoolService>;
