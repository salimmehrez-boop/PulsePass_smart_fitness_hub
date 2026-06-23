import { Prisma, type PrismaClient, type EventCategory, type EventLevel, type EventStatus, type ActivityType } from '@prisma/client';

export class EventError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EventError';
  }
}

export class EventForbiddenError extends Error {
  constructor(message = 'Accès refusé.') {
    super(message);
    this.name = 'EventForbiddenError';
  }
}

export interface EventFilters {
  category?: EventCategory;
  level?: EventLevel;
  activityType?: ActivityType;
  status?: EventStatus;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  startFrom?: Date;
  startTo?: Date;
  maxPrice?: number;
  cursor?: string;
  limit?: number;
}

export interface CreateEventInput {
  title: string;
  description: string;
  category: EventCategory;
  level: EventLevel;
  activityType: ActivityType;
  startAt: Date;
  endAt: Date;
  address: string;
  latitude: number;
  longitude: number;
  capacity: number;
  price?: number;
  requiresMedical?: boolean;
  coverPhotoUrl?: string;
  routeGeoJson?: unknown;
  customFormFields?: unknown[];
}

export interface UpdateEventInput {
  title?: string;
  description?: string;
  capacity?: number;
  price?: number;
  requiresMedical?: boolean;
  coverPhotoUrl?: string;
  routeGeoJson?: unknown;
  status?: EventStatus;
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

function formatEvent(event: EventWithOrganizer) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    category: event.category,
    level: event.level,
    activityType: event.activityType,
    startAt: event.startAt,
    endAt: event.endAt,
    address: event.address,
    latitude: event.latitude,
    longitude: event.longitude,
    coverPhotoUrl: event.coverPhotoUrl,
    capacity: event.capacity,
    registeredCount: event.registeredCount,
    placesLeft: event.capacity - event.registeredCount,
    price: event.price,
    requiresMedical: event.requiresMedical,
    status: event.status,
    createdAt: event.createdAt,
    organizer: event.organizer
      ? {
          id: event.organizer.id,
          firstName: event.organizer.firstName,
          lastName: event.organizer.lastName,
          avatarUrl: event.organizer.avatarUrl,
          role: event.organizer.role,
        }
      : null,
  };
}

const organizerSelect = {
  id: true,
  firstName: true,
  lastName: true,
  avatarUrl: true,
  role: true,
} as const;

type EventWithOrganizer = Prisma.EventGetPayload<{
  include: { organizer: { select: typeof organizerSelect } };
}>;

export function createEventService(prisma: PrismaClient) {
  async function create(organizerId: string, input: CreateEventInput) {
    if (new Date(input.startAt) >= new Date(input.endAt)) {
      throw new EventError('La date de fin doit être après la date de début.');
    }
    if (new Date(input.startAt) <= new Date()) {
      throw new EventError("La date de début doit être dans le futur.");
    }

    const event = await prisma.event.create({
      data: {
        organizerId,
        title: input.title,
        description: input.description,
        category: input.category,
        level: input.level,
        activityType: input.activityType,
        startAt: new Date(input.startAt),
        endAt: new Date(input.endAt),
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        capacity: input.capacity,
        price: input.price ?? 0,
        requiresMedical: input.requiresMedical ?? false,
        coverPhotoUrl: input.coverPhotoUrl,
        routeGeoJson: (input.routeGeoJson as Prisma.InputJsonValue) ?? Prisma.DbNull,
        customFormFields: (input.customFormFields ?? []) as Prisma.InputJsonValue,
        status: 'DRAFT',
      },
      include: { organizer: { select: organizerSelect } },
    });

    return formatEvent(event);
  }

  async function findById(id: string) {
    const event = await prisma.event.findUnique({
      where: { id },
      include: { organizer: { select: organizerSelect } },
    });

    if (!event) throw new EventError('Événement introuvable.');
    return formatEvent(event);
  }

  async function list(filters: EventFilters) {
    const limit = Math.min(filters.limit ?? 20, 50);
    const status = filters.status ?? 'PUBLISHED';

    const where: Prisma.EventWhereInput = {
      status,
      ...(filters.category && { category: filters.category }),
      ...(filters.level && { level: filters.level }),
      ...(filters.activityType && { activityType: filters.activityType }),
      ...(filters.maxPrice !== undefined && { price: { lte: filters.maxPrice } }),
      ...(filters.startFrom && { startAt: { gte: filters.startFrom } }),
      ...(filters.startTo && { startAt: { lte: filters.startTo } }),
      ...(filters.cursor && { id: { gt: filters.cursor } }),
    };

    const events = await prisma.event.findMany({
      where,
      include: { organizer: { select: organizerSelect } },
      orderBy: { startAt: 'asc' },
      take: limit + 1,
    });

    const hasMore = events.length > limit;
    const items = events.slice(0, limit);

    // Geo filter in-process (Haversine) when lat/lng/radius provided
    const filtered =
      filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm !== undefined
        ? items.filter(
            e =>
              haversineDistanceKm(filters.lat!, filters.lng!, e.latitude, e.longitude) <=
              filters.radiusKm!
          )
        : items;

    return {
      items: filtered.map(formatEvent),
      nextCursor: hasMore ? items[items.length - 1]?.id : null,
    };
  }

  async function update(userId: string, id: string, input: UpdateEventInput, isAdmin = false) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) throw new EventError('Événement introuvable.');

    if (!isAdmin && event.organizerId !== userId) {
      throw new EventForbiddenError();
    }

    if (event.status === 'CANCELLED') {
      throw new EventError('Un événement annulé ne peut pas être modifié.');
    }

    const updated = await prisma.event.update({
      where: { id },
      data: {
        ...(input.title && { title: input.title }),
        ...(input.description && { description: input.description }),
        ...(input.capacity !== undefined && { capacity: input.capacity }),
        ...(input.price !== undefined && { price: input.price }),
        ...(input.requiresMedical !== undefined && { requiresMedical: input.requiresMedical }),
        ...(input.coverPhotoUrl && { coverPhotoUrl: input.coverPhotoUrl }),
        ...(input.routeGeoJson !== undefined && {
          routeGeoJson: input.routeGeoJson === null
            ? Prisma.DbNull
            : (input.routeGeoJson as Prisma.InputJsonValue),
        }),
        ...(input.status && { status: input.status }),
      },
      include: { organizer: { select: organizerSelect } },
    });

    return formatEvent(updated);
  }

  async function publish(userId: string, id: string, isAdmin = false) {
    return update(userId, id, { status: 'PUBLISHED' }, isAdmin);
  }

  async function cancel(userId: string, id: string, isAdmin = false) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) throw new EventError('Événement introuvable.');

    if (!isAdmin && event.organizerId !== userId) {
      throw new EventForbiddenError();
    }

    await prisma.event.update({ where: { id }, data: { status: 'CANCELLED' } });
  }

  return { create, findById, list, update, publish, cancel };
}

export type EventService = ReturnType<typeof createEventService>;
