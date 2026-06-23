import type { PrismaClient, BrandMemberRole } from '@prisma/client';

export class BrandError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BrandError';
  }
}

export class BrandForbiddenError extends BrandError {
  constructor() {
    super('Accès refusé.');
    this.name = 'BrandForbiddenError';
  }
}

export interface BrandInput {
  name: string;
  description?: string;
  logoUrl?: string;
  website?: string;
}

export interface BrandUpdateInput {
  name?: string;
  description?: string;
  logoUrl?: string;
  website?: string;
}

export interface BrandItem {
  id: string;
  name: string;
  description: string | null;
  logoUrl: string | null;
  website: string | null;
  memberCount: number;
  facilityCount: number;
  createdAt: string;
}

export interface BrandMemberItem {
  userId: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: BrandMemberRole;
  joinedAt: string;
}

export interface BrandFacilityItem {
  id: string;
  name: string;
  address: string;
  partnerId: string;
  equipment: string[];
  amenities: string[];
  superficie: number | null;
}

export interface BrandAnalytics {
  period: { start: string; end: string; days: number };
  totalCheckIns: number;
  totalRevenue: number;
  activeMembers: number;
  facilities: { id: string; name: string; checkIns: number; revenue: number }[];
  trends: { checkInsChange: number; revenueChange: number };
}

export interface BrandService {
  create(userId: string, input: BrandInput): Promise<BrandItem>;
  get(userId: string, brandId: string): Promise<BrandItem>;
  update(userId: string, brandId: string, input: BrandUpdateInput): Promise<BrandItem>;
  remove(userId: string, brandId: string): Promise<void>;
  listMine(userId: string): Promise<BrandItem[]>;

  listFacilities(userId: string, brandId: string): Promise<BrandFacilityItem[]>;
  assignFacility(userId: string, brandId: string, facilityId: string): Promise<void>;
  unassignFacility(userId: string, brandId: string, facilityId: string): Promise<void>;

  listMembers(userId: string, brandId: string): Promise<BrandMemberItem[]>;
  addMember(
    userId: string,
    brandId: string,
    targetEmail: string,
    role: BrandMemberRole
  ): Promise<BrandMemberItem>;
  updateMemberRole(
    userId: string,
    brandId: string,
    targetUserId: string,
    role: BrandMemberRole
  ): Promise<BrandMemberItem>;
  removeMember(userId: string, brandId: string, targetUserId: string): Promise<void>;

  getAnalytics(userId: string, brandId: string, days?: number): Promise<BrandAnalytics>;
}

const ROLE_WEIGHT: Record<BrandMemberRole, number> = { OWNER: 3, ADMIN: 2, STAFF: 1 };

export function createBrandService(prisma: PrismaClient): BrandService {
  async function getMembership(userId: string, brandId: string) {
    const m = await prisma.brandMember.findUnique({
      where: { brandId_userId: { brandId, userId } },
    });
    if (!m) throw new BrandForbiddenError();
    return m;
  }

  async function assertRole(userId: string, brandId: string, minRole: BrandMemberRole) {
    const m = await getMembership(userId, brandId);
    if (ROLE_WEIGHT[m.role] < ROLE_WEIGHT[minRole]) throw new BrandForbiddenError();
    return m;
  }

  async function formatBrand(brand: {
    id: string;
    name: string;
    description: string | null;
    logoUrl: string | null;
    website: string | null;
    createdAt: Date;
    _count?: { members: number; facilities: number };
  }) {
    return {
      id: brand.id,
      name: brand.name,
      description: brand.description,
      logoUrl: brand.logoUrl,
      website: brand.website,
      memberCount: brand._count?.members ?? 0,
      facilityCount: brand._count?.facilities ?? 0,
      createdAt: brand.createdAt.toISOString(),
    };
  }

  return {
    async create(userId, input) {
      const { id } = await prisma.$transaction(async tx => {
        const b = await tx.brand.create({
          data: {
            name: input.name,
            description: input.description,
            logoUrl: input.logoUrl,
            website: input.website,
          },
        });
        await tx.brandMember.create({
          data: { brandId: b.id, userId, role: 'OWNER' },
        });
        return b;
      });
      const brand = await prisma.brand.findUniqueOrThrow({
        where: { id },
        include: { _count: { select: { members: true, facilities: true } } },
      });
      return formatBrand(brand);
    },

    async get(userId, brandId) {
      await getMembership(userId, brandId);
      const brand = await prisma.brand.findUnique({
        where: { id: brandId },
        include: { _count: { select: { members: true, facilities: true } } },
      });
      if (!brand) throw new BrandError('Enseigne introuvable.');
      return formatBrand(brand);
    },

    async update(userId, brandId, input) {
      await assertRole(userId, brandId, 'ADMIN');
      const brand = await prisma.brand.update({
        where: { id: brandId },
        data: {
          name: input.name,
          description: input.description,
          logoUrl: input.logoUrl,
          website: input.website,
        },
        include: { _count: { select: { members: true, facilities: true } } },
      });
      return formatBrand(brand);
    },

    async remove(userId, brandId) {
      await assertRole(userId, brandId, 'OWNER');
      await prisma.brand.delete({ where: { id: brandId } });
    },

    async listMine(userId) {
      const memberships = await prisma.brandMember.findMany({
        where: { userId },
        include: {
          brand: {
            include: { _count: { select: { members: true, facilities: true } } },
          },
        },
        orderBy: { createdAt: 'asc' },
      });
      return Promise.all(memberships.map(m => formatBrand(m.brand)));
    },

    async listFacilities(userId, brandId) {
      await getMembership(userId, brandId);
      const facilities = await prisma.facility.findMany({
        where: { brandId },
        orderBy: { name: 'asc' },
      });
      return facilities.map(f => ({
        id: f.id,
        name: f.name,
        address: f.address,
        partnerId: f.partnerId,
        equipment: f.equipment,
        amenities: f.amenities,
        superficie: f.superficie,
      }));
    },

    async assignFacility(userId, brandId, facilityId) {
      await assertRole(userId, brandId, 'ADMIN');
      const facility = await prisma.facility.findFirst({
        where: { id: facilityId, partnerId: userId },
      });
      if (!facility) {
        throw new BrandError(
          "Salle introuvable ou non autorisée. Seul le propriétaire de la salle peut l'associer à une enseigne."
        );
      }
      await prisma.facility.update({
        where: { id: facilityId },
        data: { brandId },
      });
    },

    async unassignFacility(userId, brandId, facilityId) {
      await assertRole(userId, brandId, 'ADMIN');
      const facility = await prisma.facility.findFirst({
        where: { id: facilityId, brandId },
      });
      if (!facility) throw new BrandError('Salle non associée à cette enseigne.');
      await prisma.facility.update({
        where: { id: facilityId },
        data: { brandId: null },
      });
    },

    async listMembers(userId, brandId) {
      await getMembership(userId, brandId);
      const members = await prisma.brandMember.findMany({
        where: { brandId },
        include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } },
        orderBy: { createdAt: 'asc' },
      });
      return members.map(m => ({
        userId: m.userId,
        email: m.user.email,
        firstName: m.user.firstName,
        lastName: m.user.lastName,
        role: m.role,
        joinedAt: m.createdAt.toISOString(),
      }));
    },

    async addMember(userId, brandId, targetEmail, role) {
      await assertRole(userId, brandId, 'ADMIN');

      if (role === 'OWNER')
        throw new BrandError("Impossible d'assigner le rôle OWNER via cette route.");

      const target = await prisma.user.findUnique({
        where: { email: targetEmail },
        select: { id: true, email: true, firstName: true, lastName: true },
      });
      if (!target) throw new BrandError('Utilisateur introuvable.');

      const existing = await prisma.brandMember.findUnique({
        where: { brandId_userId: { brandId, userId: target.id } },
      });
      if (existing) throw new BrandError("Cet utilisateur est déjà membre de l'enseigne.");

      const member = await prisma.brandMember.create({
        data: { brandId, userId: target.id, role },
      });
      return {
        userId: target.id,
        email: target.email,
        firstName: target.firstName,
        lastName: target.lastName,
        role: member.role,
        joinedAt: member.createdAt.toISOString(),
      };
    },

    async updateMemberRole(userId, brandId, targetUserId, role) {
      await assertRole(userId, brandId, 'OWNER');

      if (userId === targetUserId) throw new BrandError('Impossible de modifier son propre rôle.');
      if (role === 'OWNER')
        throw new BrandError("Impossible d'assigner le rôle OWNER via cette route.");

      const member = await prisma.brandMember.update({
        where: { brandId_userId: { brandId, userId: targetUserId } },
        data: { role },
        include: { user: { select: { email: true, firstName: true, lastName: true } } },
      });
      return {
        userId: targetUserId,
        email: member.user.email,
        firstName: member.user.firstName,
        lastName: member.user.lastName,
        role: member.role,
        joinedAt: member.createdAt.toISOString(),
      };
    },

    async removeMember(userId, brandId, targetUserId) {
      await assertRole(userId, brandId, 'ADMIN');

      if (userId === targetUserId)
        throw new BrandError(
          "Impossible de se retirer soi-même. Supprimez l'enseigne si nécessaire."
        );

      const target = await prisma.brandMember.findUnique({
        where: { brandId_userId: { brandId, userId: targetUserId } },
      });
      if (!target) throw new BrandError('Membre introuvable.');
      if (target.role === 'OWNER')
        throw new BrandError("Impossible de retirer le propriétaire de l'enseigne.");

      await prisma.brandMember.delete({
        where: { brandId_userId: { brandId, userId: targetUserId } },
      });
    },

    async getAnalytics(userId, brandId, days = 30) {
      await getMembership(userId, brandId);

      const end = new Date();
      end.setHours(23, 59, 59, 999);
      const start = new Date();
      start.setDate(end.getDate() - days + 1);
      start.setHours(0, 0, 0, 0);

      const prevEnd = new Date(start);
      prevEnd.setMilliseconds(-1);
      const prevStart = new Date(prevEnd);
      prevStart.setDate(prevEnd.getDate() - days + 1);
      prevStart.setHours(0, 0, 0, 0);

      const bookings = await prisma.booking.findMany({
        where: {
          status: 'CHECKED_IN',
          checkedInAt: { gte: prevStart, lte: end },
          slot: { facility: { brandId } },
        },
        include: {
          slot: { select: { facility: { select: { id: true, name: true } } } },
        },
      });

      const current = bookings.filter(b => b.checkedInAt! >= start && b.checkedInAt! <= end);
      const previous = bookings.filter(b => b.checkedInAt! >= prevStart && b.checkedInAt! < start);

      const facilityMap = new Map<
        string,
        { id: string; name: string; checkIns: number; revenue: number }
      >();
      const uniqueUsers = new Set<string>();

      for (const b of current) {
        const { id, name } = b.slot.facility;
        const entry = facilityMap.get(id) ?? { id, name, checkIns: 0, revenue: 0 };
        entry.checkIns += 1;
        entry.revenue += b.creditsDeducted;
        facilityMap.set(id, entry);
        uniqueUsers.add(b.userId);
      }

      const pct = (cur: number, prev: number) =>
        prev === 0 ? (cur > 0 ? 100 : 0) : Math.round(((cur - prev) / prev) * 100);

      const prevRevenue = previous.reduce((s, b) => s + b.creditsDeducted, 0);
      const curRevenue = current.reduce((s, b) => s + b.creditsDeducted, 0);

      return {
        period: { start: start.toISOString(), end: end.toISOString(), days },
        totalCheckIns: current.length,
        totalRevenue: curRevenue,
        activeMembers: uniqueUsers.size,
        facilities: Array.from(facilityMap.values()).sort((a, b) => b.checkIns - a.checkIns),
        trends: {
          checkInsChange: pct(current.length, previous.length),
          revenueChange: pct(curRevenue, prevRevenue),
        },
      };
    },
  };
}
