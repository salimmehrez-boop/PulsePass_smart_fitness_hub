import type {
  PrismaClient,
  ActivityType,
  TimeSlotStatus,
  EquipmentType,
  AmenityType,
  FacilityPartnershipStatus,
  Prisma,
} from '@prisma/client';

export interface FacilityFilters {
  activity?: ActivityType;
  equipment?: EquipmentType;
  amenity?: AmenityType;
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
  equipment: EquipmentType[];
  amenities: AmenityType[];
  superficie: number | null;
  activities: ActivityType[];
  distanceKm: number | null;
  minCredits: number | null;
  rating: number;
  reviewCount: number;
  partnershipStatus: FacilityPartnershipStatus;
  isDemoCatalogueEntry: boolean;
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
const publiclyBookableStatuses: FacilityPartnershipStatus[] = ['PILOT', 'ACTIVE'];

function demoCatalogueEnabled(): boolean {
  return process.env.ENABLE_DEMO_CATALOG === 'true' || process.env.NODE_ENV !== 'production';
}

function publicFacilityWhere(): Prisma.FacilityWhereInput {
  return demoCatalogueEnabled() ? {} : { partnershipStatus: { in: publiclyBookableStatuses } };
}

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

export function createFacilityService(prisma: PrismaClient) {
  return {
    async list(filters: FacilityFilters): Promise<FacilityListItem[]> {
      const now = new Date();
      // Push categorical filters and geo bounding box to DB
      const where: Prisma.FacilityWhereInput = publicFacilityWhere();

      if (filters.activity) {
        where.slots = {
          some: { activityType: filters.activity, status: 'OPEN', startAt: { gt: now } },
        };
      }
      if (filters.equipment) {
        where.equipment = { has: filters.equipment };
      }
      if (filters.amenity) {
        where.amenities = { has: filters.amenity };
      }
      if (
        filters.lat !== undefined &&
        filters.lng !== undefined &&
        filters.maxDistanceKm !== undefined
      ) {
        const latDelta = filters.maxDistanceKm / 111;
        const lngDelta = filters.maxDistanceKm / (111 * Math.cos((filters.lat * Math.PI) / 180));
        where.latitude = { gte: filters.lat - latDelta, lte: filters.lat + latDelta };
        where.longitude = { gte: filters.lng - lngDelta, lte: filters.lng + lngDelta };
      }

      const facilities = await prisma.facility.findMany({
        where,
        include: {
          slots: {
            where: { status: 'OPEN', startAt: { gt: now } },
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
          equipment: facility.equipment,
          amenities: facility.amenities,
          superficie: facility.superficie,
          activities,
          distanceKm,
          minCredits,
          rating: 0,
          reviewCount: 0,
          partnershipStatus: facility.partnershipStatus,
          isDemoCatalogueEntry: facility.partnershipStatus === 'MARKET_LEAD',
        };
      });

      let result = withMeta;

      // Haversine exact filter (refines bounding box results)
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
      } else {
        result.sort((a, b) => {
          const byName = a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' });
          return byName !== 0 ? byName : a.id.localeCompare(b.id);
        });
      }

      const offset = filters.offset ?? 0;
      const limit = filters.limit ?? 20;
      return result.slice(offset, offset + limit);
    },

    async getById(id: string): Promise<FacilityDetail | null> {
      const now = new Date();
      const facility = await prisma.facility.findFirst({
        where: { id, ...publicFacilityWhere() },
        include: {
          slots: {
            where: { status: 'OPEN', startAt: { gt: now } },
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
        equipment: facility.equipment,
        amenities: facility.amenities,
        superficie: facility.superficie,
        activities,
        distanceKm: null,
        minCredits,
        rating: 0,
        reviewCount: 0,
        partnershipStatus: facility.partnershipStatus,
        isDemoCatalogueEntry: facility.partnershipStatus === 'MARKET_LEAD',
        openingHours: (facility.openingHours as Record<string, unknown>) ?? {},
      };
    },

    async listSlots(facilityId: string, filters: TimeSlotFilter): Promise<TimeSlotListItem[]> {
      const visibleFacility = await prisma.facility.findFirst({
        where: { id: facilityId, ...publicFacilityWhere() },
        select: { id: true },
      });
      if (!visibleFacility) return [];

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
        where: {
          id: slotId,
          facilityId,
          facility: publicFacilityWhere(),
        },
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
