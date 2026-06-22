import type { PrismaClient, ActivityType, TimeSlotStatus } from '@prisma/client';

export interface FacilityFilters {
  activity?: ActivityType;
  lat?: number;
  lng?: number;
  maxDistanceKm?: number;
  minRating?: number;
  maxCredits?: number;
  limit?: number;
  offset?: number;
}

export interface FacilityListItem {
  id: string;
  name: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  photos: string[];
  amenities: string[];
  activities: ActivityType[];
  distanceKm: number | null;
  minCredits: number | null;
  rating: number;
  reviewCount: number;
}

export interface FacilityDetail extends FacilityListItem {
  openingHours: Record<string, unknown>;
}

export interface TimeSlotFilter {
  activity?: ActivityType;
  dateFrom?: Date;
  dateTo?: Date;
  status?: TimeSlotStatus;
}

export interface TimeSlotListItem {
  id: string;
  facilityId: string;
  activityType: ActivityType;
  startAt: string;
  endAt: string;
  capacity: number;
  currentBookings: number;
  creditCost: number;
  status: TimeSlotStatus;
}

const EARTH_RADIUS_KM = 6371;

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_KM * c;
}

function pickRating(): number {
  const base = 3.5 + Math.random() * 1.5;
  return Math.round(base * 10) / 10;
}

export function createFacilityService(prisma: PrismaClient) {
  return {
    async list(filters: FacilityFilters): Promise<FacilityListItem[]> {
      const facilities = await prisma.facility.findMany({
        include: {
          slots: {
            select: {
              activityType: true,
              creditCost: true,
            },
          },
        },
      });

      const withMeta = facilities.map(facility => {
        const activities = Array.from(new Set(facility.slots.map(s => s.activityType)));
        const minCredits = facility.slots.length
          ? Math.min(...facility.slots.map(s => s.creditCost))
          : null;

        const distanceKm =
          filters.lat !== undefined && filters.lng !== undefined
            ? haversineDistance(filters.lat, filters.lng, facility.latitude, facility.longitude)
            : null;

        return {
          id: facility.id,
          name: facility.name,
          description: facility.description,
          address: facility.address,
          latitude: facility.latitude,
          longitude: facility.longitude,
          photos: facility.photos,
          amenities: facility.amenities,
          activities,
          distanceKm,
          minCredits,
          rating: pickRating(),
          reviewCount: Math.floor(Math.random() * 200),
        };
      });

      let result = withMeta;

      if (filters.activity) {
        result = result.filter(f => f.activities.includes(filters.activity!));
      }

      if (
        filters.maxDistanceKm !== undefined &&
        filters.lat !== undefined &&
        filters.lng !== undefined
      ) {
        result = result.filter(
          f => f.distanceKm !== null && f.distanceKm <= filters.maxDistanceKm!
        );
      }

      if (filters.minRating !== undefined) {
        result = result.filter(f => f.rating >= filters.minRating!);
      }

      if (filters.maxCredits !== undefined) {
        result = result.filter(f => f.minCredits !== null && f.minCredits <= filters.maxCredits!);
      }

      if (filters.lat !== undefined && filters.lng !== undefined) {
        result.sort((a, b) => {
          if (a.distanceKm === null) return 1;
          if (b.distanceKm === null) return -1;
          return a.distanceKm - b.distanceKm;
        });
      }

      const offset = filters.offset ?? 0;
      const limit = filters.limit ?? 20;
      return result.slice(offset, offset + limit);
    },

    async getById(id: string): Promise<FacilityDetail | null> {
      const facility = await prisma.facility.findUnique({
        where: { id },
        include: {
          slots: {
            select: {
              activityType: true,
              creditCost: true,
            },
          },
        },
      });

      if (!facility) return null;

      const activities = Array.from(new Set(facility.slots.map(s => s.activityType)));
      const minCredits = facility.slots.length
        ? Math.min(...facility.slots.map(s => s.creditCost))
        : null;

      return {
        id: facility.id,
        name: facility.name,
        description: facility.description,
        address: facility.address,
        latitude: facility.latitude,
        longitude: facility.longitude,
        photos: facility.photos,
        amenities: facility.amenities,
        activities,
        distanceKm: null,
        minCredits,
        rating: pickRating(),
        reviewCount: Math.floor(Math.random() * 200),
        openingHours: (facility.openingHours as Record<string, unknown>) ?? {},
      };
    },

    async listSlots(facilityId: string, filters: TimeSlotFilter): Promise<TimeSlotListItem[]> {
      const where: {
        facilityId: string;
        activityType?: ActivityType;
        status?: TimeSlotStatus;
        startAt?: { gte?: Date; lte?: Date };
      } = { facilityId };

      if (filters.activity) {
        where.activityType = filters.activity;
      }

      if (filters.status) {
        where.status = filters.status;
      }

      if (filters.dateFrom || filters.dateTo) {
        where.startAt = {};
        if (filters.dateFrom) where.startAt.gte = filters.dateFrom;
        if (filters.dateTo) where.startAt.lte = filters.dateTo;
      }

      const slots = await prisma.timeSlot.findMany({
        where,
        orderBy: { startAt: 'asc' },
      });

      return slots.map(slot => ({
        id: slot.id,
        facilityId: slot.facilityId,
        activityType: slot.activityType,
        startAt: slot.startAt.toISOString(),
        endAt: slot.endAt.toISOString(),
        capacity: slot.capacity,
        currentBookings: slot.currentBookings,
        creditCost: slot.creditCost,
        status: slot.status,
      }));
    },

    async getSlotById(facilityId: string, slotId: string): Promise<TimeSlotListItem | null> {
      const slot = await prisma.timeSlot.findFirst({
        where: { id: slotId, facilityId },
      });

      if (!slot) return null;

      return {
        id: slot.id,
        facilityId: slot.facilityId,
        activityType: slot.activityType,
        startAt: slot.startAt.toISOString(),
        endAt: slot.endAt.toISOString(),
        capacity: slot.capacity,
        currentBookings: slot.currentBookings,
        creditCost: slot.creditCost,
        status: slot.status,
      };
    },
  };
}

export type FacilityService = ReturnType<typeof createFacilityService>;
