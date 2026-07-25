import crypto from 'crypto';
import type {
  EligibilityStatus,
  OrganizationMemberRole,
  OrganizationStatus,
  PrismaClient,
} from '@prisma/client';
import { creditWallet } from './wallet.js';

const INVITATION_TTL_DAYS = 14;

export class OrganizationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OrganizationError';
  }
}

export interface CreateOrganizationInput {
  name: string;
  slug: string;
  logoUrl?: string;
  primaryColor?: string;
  allowedEmailDomains?: string[];
}

export interface UpdateOrganizationPolicyInput {
  status?: OrganizationStatus;
  logoUrl?: string | null;
  primaryColor?: string | null;
  allowedEmailDomains?: string[];
  employerContribution?: number;
  employeeContribution?: number;
  monthlyWalletCap?: number;
  setupFeeMad?: number;
  minimumMonthlyFeeMad?: number;
  activeEmployeeFeeMad?: number;
  subscriptionStartsAt?: Date | null;
  subscriptionEndsAt?: Date | null;
}

export interface InviteEmployeeInput {
  email: string;
  role?: OrganizationMemberRole;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function hashInvitationToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export async function getPendingInvitation(prisma: PrismaClient, token: string) {
  const invitation = await prisma.organizationInvitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    include: { organization: true },
  });

  if (!invitation || invitation.status !== 'PENDING') {
    throw new OrganizationError('Invitation invalide ou déjà utilisée.');
  }
  if (invitation.expiresAt <= new Date()) {
    await prisma.organizationInvitation.update({
      where: { id: invitation.id },
      data: { status: 'EXPIRED' },
    });
    throw new OrganizationError('Cette invitation a expiré.');
  }
  if (!['PILOT', 'ACTIVE'].includes(invitation.organization.status)) {
    throw new OrganizationError("L'accès de cette entreprise est suspendu.");
  }

  return invitation;
}

export function createOrganizationService(prisma: PrismaClient) {
  async function assertOrganizationAdmin(userId: string, organizationId: string) {
    const member = await prisma.organizationMember.findFirst({
      where: { organizationId, userId, role: 'ADMIN', status: 'ACTIVE' },
    });
    if (!member) throw new OrganizationError('Accès administrateur entreprise requis.');
  }

  return {
    async listAll() {
      return prisma.organization.findMany({
        include: {
          _count: { select: { members: true, bookings: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    },

    async create(input: CreateOrganizationInput) {
      return prisma.organization.create({
        data: {
          ...input,
          slug: input.slug.toLowerCase(),
          allowedEmailDomains: (input.allowedEmailDomains ?? []).map(d => d.toLowerCase()),
        },
      });
    },

    async listForUser(userId: string) {
      return prisma.organizationMember.findMany({
        where: { userId },
        include: { organization: true },
        orderBy: { createdAt: 'asc' },
      });
    },

    async invite(userId: string, organizationId: string, input: InviteEmployeeInput) {
      await assertOrganizationAdmin(userId, organizationId);
      const email = normalizeEmail(input.email);
      const organization = await prisma.organization.findUnique({ where: { id: organizationId } });
      if (!organization) throw new OrganizationError('Entreprise introuvable.');

      if (organization.allowedEmailDomains.length > 0) {
        const domain = email.split('@')[1];
        if (!domain || !organization.allowedEmailDomains.includes(domain)) {
          throw new OrganizationError("Le domaine email n'est pas autorisé pour cette entreprise.");
        }
      }

      const existingMember = await prisma.organizationMember.findFirst({
        where: { organizationId, user: { email } },
      });
      if (existingMember)
        throw new OrganizationError('Cet employé appartient déjà à l’entreprise.');

      await prisma.organizationInvitation.updateMany({
        where: { organizationId, email, status: 'PENDING' },
        data: { status: 'REVOKED' },
      });

      const rawToken = crypto.randomBytes(32).toString('hex');
      const expiresAt = new Date(Date.now() + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000);
      const invitation = await prisma.organizationInvitation.create({
        data: {
          organizationId,
          email,
          role: input.role ?? 'EMPLOYEE',
          tokenHash: hashInvitationToken(rawToken),
          expiresAt,
          createdById: userId,
        },
      });

      return {
        id: invitation.id,
        email,
        role: invitation.role,
        expiresAt,
        invitationToken: rawToken,
      };
    },

    async listMembers(userId: string, organizationId: string) {
      await assertOrganizationAdmin(userId, organizationId);
      return prisma.organizationMember.findMany({
        where: { organizationId },
        include: {
          user: { select: { id: true, email: true, firstName: true, lastName: true } },
        },
        orderBy: { createdAt: 'desc' },
      });
    },

    async getDashboard(userId: string, organizationId: string) {
      await assertOrganizationAdmin(userId, organizationId);
      const organization = await prisma.organization.findUnique({ where: { id: organizationId } });
      if (!organization) throw new OrganizationError('Entreprise introuvable.');

      const monthStart = new Date();
      monthStart.setUTCDate(1);
      monthStart.setUTCHours(0, 0, 0, 0);
      const [activeEmployees, pendingInvitations, bookings, employerFunding] = await Promise.all([
        prisma.organizationMember.count({
          where: { organizationId, role: 'EMPLOYEE', status: 'ACTIVE' },
        }),
        prisma.organizationInvitation.count({
          where: { organizationId, status: 'PENDING', expiresAt: { gt: new Date() } },
        }),
        prisma.booking.findMany({
          where: { organizationId, createdAt: { gte: monthStart }, status: { not: 'CANCELLED' } },
          select: { creditsDeducted: true, status: true },
        }),
        prisma.transaction.aggregate({
          where: {
            organizationId,
            fundingSource: 'EMPLOYER',
            type: 'CREDIT',
            createdAt: { gte: monthStart },
          },
          _sum: { amount: true },
        }),
      ]);

      return {
        organization,
        activeEmployees,
        pendingInvitations,
        visitsThisMonth: bookings.filter(item => item.status === 'CHECKED_IN').length,
        bookingsThisMonth: bookings.length,
        creditsUsedThisMonth: bookings.reduce((sum, item) => sum + item.creditsDeducted, 0),
        employerFundedThisMonth: employerFunding._sum.amount ?? 0,
      };
    },

    async updateMember(
      userId: string,
      organizationId: string,
      memberId: string,
      input: {
        role?: OrganizationMemberRole;
        status?: EligibilityStatus;
        eligibleUntil?: Date | null;
      }
    ) {
      await assertOrganizationAdmin(userId, organizationId);
      const member = await prisma.organizationMember.findFirst({
        where: { id: memberId, organizationId },
      });
      if (!member) throw new OrganizationError('Employé introuvable.');
      return prisma.organizationMember.update({ where: { id: memberId }, data: input });
    },

    async fundMemberWallet(
      userId: string,
      organizationId: string,
      memberId: string,
      amount: number
    ) {
      await assertOrganizationAdmin(userId, organizationId);
      return prisma.$transaction(async tx => {
        const member = await tx.organizationMember.findFirst({
          where: { id: memberId, organizationId, status: 'ACTIVE' },
          include: { organization: true, user: { select: { id: true } } },
        });
        if (!member) throw new OrganizationError('Employé actif introuvable.');
        const monthStart = new Date();
        monthStart.setUTCDate(1);
        monthStart.setUTCHours(0, 0, 0, 0);
        const fundedThisMonth = await tx.transaction.aggregate({
          where: {
            wallet: { userId: member.userId },
            organizationId,
            type: 'CREDIT',
            fundingSource: 'EMPLOYER',
            createdAt: { gte: monthStart },
          },
          _sum: { amount: true },
        });
        if ((fundedThisMonth._sum.amount ?? 0) + amount > member.organization.monthlyWalletCap) {
          throw new OrganizationError(
            `Le seuil mensuel de ${member.organization.monthlyWalletCap} MAD est dépassé.`
          );
        }
        const wallet = await creditWallet(tx, {
          userId: member.user.id,
          amount,
          source: 'EMPLOYER',
          organizationId,
        });
        return {
          balance: wallet.balance,
          employerBalance: wallet.employerBalance,
          employeeBalance: wallet.employeeBalance,
          promotionalBalance: wallet.promotionalBalance,
        };
      });
    },

    async updatePolicy(
      userId: string,
      organizationId: string,
      input: UpdateOrganizationPolicyInput,
      isGlobalAdmin = false
    ) {
      if (!isGlobalAdmin) await assertOrganizationAdmin(userId, organizationId);
      return prisma.organization.update({ where: { id: organizationId }, data: input });
    },
  };
}

export type OrganizationService = ReturnType<typeof createOrganizationService>;
