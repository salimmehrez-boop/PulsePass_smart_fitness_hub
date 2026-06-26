import {
  Prisma,
  type PrismaClient,
  type EventCategory,
  type EventLevel,
  type EventStatus,
  type ActivityType,
} from '@prisma/client';
import type { Server as SocketServer } from 'socket.io';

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

export class EventNotFoundError extends EventError {
  constructor() {
    super('Événement introuvable.');
    this.name = 'EventNotFoundError';
  }
}

export type EventSortBy = 'date' | 'price' | 'popularity';

// Cursor encoding: base64 of `${sortFieldValue}|${id}`
function encodeCursor(sortValue: string, id: string): string {
  return Buffer.from(`${sortValue}|${id}`).toString('base64url');
}

function decodeCursor(cursor: string): { sortValue: string; id: string } | null {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const sep = raw.indexOf('|');
    if (sep === -1) return null;
    return { sortValue: raw.slice(0, sep), id: raw.slice(sep + 1) };
  } catch {
    return null;
  }
}

export interface EventFilters {
  category?: EventCategory;
  level?: EventLevel;
  activityType?: ActivityType;
  status?: EventStatus;
  search?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  startFrom?: Date;
  startTo?: Date;
  maxPrice?: number;
  sortBy?: EventSortBy;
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
  startAt?: Date;
  endAt?: Date;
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
    routeGeoJson: event.routeGeoJson ?? null,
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

export function emitPlacesUpdate(
  io: SocketServer,
  event: { id: string; capacity: number; registeredCount: number; status: EventStatus }
) {
  const placesLeft = event.capacity - event.registeredCount;
  io.to(`event:${event.id}:places`).emit('event:places:update', {
    eventId: event.id,
    placesLeft,
    registeredCount: event.registeredCount,
    isFull: placesLeft === 0,
  });
}

export function createEventService(prisma: PrismaClient) {
  async function create(organizerId: string, input: CreateEventInput) {
    if (new Date(input.startAt) >= new Date(input.endAt)) {
      throw new EventError('La date de fin doit être après la date de début.');
    }
    if (new Date(input.startAt) <= new Date()) {
      throw new EventError('La date de début doit être dans le futur.');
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
    const [event, waitlistCount] = await Promise.all([
      prisma.event.findUnique({
        where: { id },
        include: { organizer: { select: organizerSelect } },
      }),
      prisma.eventRegistration.count({ where: { eventId: id, status: 'WAITLISTED' } }),
    ]);

    if (!event) throw new EventNotFoundError();
    return { ...formatEvent(event), waitlistCount };
  }

  async function list(filters: EventFilters) {
    const limit = Math.min(filters.limit ?? 20, 50);
    const status = filters.status ?? 'PUBLISHED';

    const orderBy: Prisma.EventOrderByWithRelationInput[] =
      filters.sortBy === 'price'
        ? [{ price: 'asc' }, { id: 'asc' }]
        : filters.sortBy === 'popularity'
          ? [{ registeredCount: 'desc' }, { id: 'asc' }]
          : [{ startAt: 'asc' }, { id: 'asc' }];

    // Keyset pagination: cursor encodes (sortFieldValue|id)
    let cursorCondition: Prisma.EventWhereInput | undefined;
    if (filters.cursor) {
      const decoded = decodeCursor(filters.cursor);
      if (decoded) {
        const { sortValue, id } = decoded;
        if (filters.sortBy === 'price') {
          const price = Number(sortValue);
          cursorCondition = {
            OR: [{ price: { gt: price } }, { price, id: { gt: id } }],
          };
        } else if (filters.sortBy === 'popularity') {
          const count = Number(sortValue);
          cursorCondition = {
            OR: [{ registeredCount: { lt: count } }, { registeredCount: count, id: { gt: id } }],
          };
        } else {
          // date sort
          const startAt = new Date(sortValue);
          cursorCondition = {
            OR: [{ startAt: { gt: startAt } }, { startAt, id: { gt: id } }],
          };
        }
      }
    }

    // Geo bounding box pre-filter pushed to DB before expensive in-process Haversine
    let geoBounds: Prisma.EventWhereInput = {};
    if (filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm !== undefined) {
      const latDelta = filters.radiusKm / 111;
      const lngDelta = filters.radiusKm / (111 * Math.cos((filters.lat * Math.PI) / 180));
      geoBounds = {
        latitude: { gte: filters.lat - latDelta, lte: filters.lat + latDelta },
        longitude: { gte: filters.lng - lngDelta, lte: filters.lng + lngDelta },
      };
    }

    const where: Prisma.EventWhereInput = {
      status,
      ...(filters.category && { category: filters.category }),
      ...(filters.level && { level: filters.level }),
      ...(filters.activityType && { activityType: filters.activityType }),
      ...(filters.maxPrice !== undefined && { price: { lte: filters.maxPrice } }),
      ...(filters.startFrom && { startAt: { gte: filters.startFrom } }),
      ...(filters.startTo && { startAt: { lte: filters.startTo } }),
      ...geoBounds,
      ...(cursorCondition ?? {}),
      ...(filters.search
        ? {
            AND: [
              {
                OR: [
                  { title: { contains: filters.search, mode: 'insensitive' } },
                  { description: { contains: filters.search, mode: 'insensitive' } },
                  { address: { contains: filters.search, mode: 'insensitive' } },
                ],
              },
            ],
          }
        : {}),
    };

    const events = await prisma.event.findMany({
      where,
      include: { organizer: { select: organizerSelect } },
      orderBy,
      take: limit + 1,
    });

    const hasMore = events.length > limit;
    const items = events.slice(0, limit);

    // Haversine geo filter applied in-process after DB fetch
    const filtered =
      filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm !== undefined
        ? items.filter(
            e =>
              haversineDistanceKm(filters.lat!, filters.lng!, e.latitude, e.longitude) <=
              filters.radiusKm!
          )
        : items;

    // Attach distance_km for client-side display/sort when coords provided
    const withDistance = filtered.map(e => {
      const formatted = formatEvent(e);
      if (filters.lat !== undefined && filters.lng !== undefined) {
        return {
          ...formatted,
          distanceKm:
            Math.round(
              haversineDistanceKm(filters.lat, filters.lng, e.latitude, e.longitude) * 10
            ) / 10,
        };
      }
      return formatted;
    });

    // Sort by distance when sortBy=distance (or when geo params provided with no other sort)
    if (
      filters.lat !== undefined &&
      filters.lng !== undefined &&
      (filters.sortBy === 'date' || !filters.sortBy)
    ) {
      // keep DB date sort — distance is informational only
    }

    let nextCursor: string | null = null;
    if (hasMore && items.length > 0) {
      const last = items[items.length - 1];
      const sortVal =
        filters.sortBy === 'price'
          ? String(last.price)
          : filters.sortBy === 'popularity'
            ? String(last.registeredCount)
            : last.startAt.toISOString();
      nextCursor = encodeCursor(sortVal, last.id);
    }

    return { items: withDistance, nextCursor };
  }

  async function update(userId: string, id: string, input: UpdateEventInput, isAdmin = false) {
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) throw new EventNotFoundError();

    if (!isAdmin && event.organizerId !== userId) {
      throw new EventForbiddenError();
    }

    if (event.status === 'CANCELLED') {
      throw new EventError('Un événement annulé ne peut pas être modifié.');
    }

    if (input.startAt && input.endAt && new Date(input.startAt) >= new Date(input.endAt)) {
      throw new EventError('La date de fin doit être après la date de début.');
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
          routeGeoJson:
            input.routeGeoJson === null
              ? Prisma.DbNull
              : (input.routeGeoJson as Prisma.InputJsonValue),
        }),
        ...(input.status && { status: input.status }),
        ...(input.startAt && { startAt: new Date(input.startAt) }),
        ...(input.endAt && { endAt: new Date(input.endAt) }),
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
    if (!event) throw new EventNotFoundError();

    if (!isAdmin && event.organizerId !== userId) {
      throw new EventForbiddenError();
    }

    if (event.status === 'CANCELLED') {
      throw new EventError('Cet événement est déjà annulé.');
    }

    // Cancel all active registrations and cancel/waitlist entries in one transaction
    await prisma.$transaction(async tx => {
      await tx.event.update({ where: { id }, data: { status: 'CANCELLED' } });

      // Cancel all non-cancelled registrations
      await tx.eventRegistration.updateMany({
        where: { eventId: id, status: { not: 'CANCELLED' } },
        data: { status: 'CANCELLED' },
      });
    });
  }

  return { create, findById, list, update, publish, cancel };
}

export type EventService = ReturnType<typeof createEventService>;
