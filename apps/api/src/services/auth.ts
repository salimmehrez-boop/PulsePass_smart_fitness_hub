import type { FastifyInstance } from 'fastify';
import type { PrismaClient, User } from '@prisma/client';
import type { Redis } from 'ioredis';
import { hashPassword, verifyPassword } from '../lib/passwords.js';
import { generateRefreshToken, hashToken } from '../lib/tokens.js';
import { addDays } from '../lib/dates.js';
import type { EmailVerificationService } from './emailVerification.js';
import { getPendingInvitation } from './organization.js';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface RegisterInput {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  invitationToken?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

const REFRESH_TOKEN_TTL_DAYS = 30;
const ACCESS_TOKEN_TTL_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

const BRUTE_LOCK_PREFIX = 'auth:lock:';
const BRUTE_COUNT_PREFIX = 'auth:fails:';

export function createAuthService(
  app: FastifyInstance,
  prisma: PrismaClient,
  emailVerificationService?: EmailVerificationService,
  redis?: Redis
) {
  // In-process fallback for single-instance / test environments
  const localFailedAttempts = new Map<string, { count: number; lockedUntil?: Date }>();

  async function checkBruteForce(email: string): Promise<void> {
    const key = email.toLowerCase();
    if (redis) {
      const lock = await redis.get(`${BRUTE_LOCK_PREFIX}${key}`);
      if (lock) {
        const ttl = await redis.ttl(`${BRUTE_LOCK_PREFIX}${key}`);
        throw new Error(`Account temporarily locked. Try again in ${Math.max(ttl, 1)} seconds.`);
      }
    } else {
      const record = localFailedAttempts.get(key);
      if (record?.lockedUntil && record.lockedUntil > new Date()) {
        const seconds = Math.ceil((record.lockedUntil.getTime() - Date.now()) / 1000);
        throw new Error(`Account temporarily locked. Try again in ${seconds} seconds.`);
      }
    }
  }

  async function recordFailedAttempt(email: string): Promise<void> {
    const key = email.toLowerCase();
    if (redis) {
      const countKey = `${BRUTE_COUNT_PREFIX}${key}`;
      const count = await redis.incr(countKey);
      await redis.expire(countKey, LOCKOUT_MINUTES * 60);
      if (count >= MAX_FAILED_ATTEMPTS) {
        await redis.setex(`${BRUTE_LOCK_PREFIX}${key}`, LOCKOUT_MINUTES * 60, '1');
        await redis.del(countKey);
      }
    } else {
      const record = localFailedAttempts.get(key) ?? { count: 0 };
      record.count += 1;
      if (record.count >= MAX_FAILED_ATTEMPTS) {
        record.lockedUntil = new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000);
        record.count = 0;
      }
      localFailedAttempts.set(key, record);
    }
  }

  async function clearFailedAttempts(email: string): Promise<void> {
    const key = email.toLowerCase();
    if (redis) {
      await redis.del(`${BRUTE_LOCK_PREFIX}${key}`, `${BRUTE_COUNT_PREFIX}${key}`);
    } else {
      localFailedAttempts.delete(key);
    }
  }

  async function assertCorporateAccess(user: User): Promise<void> {
    if (user.role !== 'USER' || process.env.ALLOW_PUBLIC_REGISTRATION === 'true') return;
    const now = new Date();
    const membership = await prisma.organizationMember.findFirst({
      where: {
        userId: user.id,
        status: 'ACTIVE',
        eligibleFrom: { lte: now },
        OR: [{ eligibleUntil: null }, { eligibleUntil: { gt: now } }],
        organization: { status: { in: ['PILOT', 'ACTIVE'] } },
      },
    });
    if (!membership) throw new Error("Accès suspendu : aucune éligibilité d'entreprise active.");
  }

  async function generateAuthTokens(
    user: User,
    deviceInfo?: { userAgent?: string; ipAddress?: string }
  ): Promise<AuthTokens> {
    const accessToken = await app.jwt.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
      },
      { expiresIn: `${ACCESS_TOKEN_TTL_MINUTES}m` }
    );

    const rawRefreshToken = generateRefreshToken();
    const tokenHash = hashToken(rawRefreshToken);

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: addDays(new Date(), REFRESH_TOKEN_TTL_DAYS),
      },
    });

    if (deviceInfo) {
      const existing = deviceInfo.userAgent
        ? await prisma.device.findFirst({
            where: { userId: user.id, userAgent: deviceInfo.userAgent },
          })
        : null;

      if (existing) {
        await prisma.device.update({
          where: { id: existing.id },
          data: { lastActiveAt: new Date(), ipAddress: deviceInfo.ipAddress },
        });
      } else {
        await prisma.device.create({
          data: {
            userId: user.id,
            platform: 'unknown',
            userAgent: deviceInfo.userAgent,
            ipAddress: deviceInfo.ipAddress,
          },
        });
      }
    }

    return {
      accessToken,
      refreshToken: rawRefreshToken,
      expiresIn: ACCESS_TOKEN_TTL_MINUTES * 60,
    };
  }

  async function register(input: RegisterInput): Promise<AuthTokens> {
    const normalizedEmail = input.email.toLowerCase();
    const allowPublicRegistration = process.env.ALLOW_PUBLIC_REGISTRATION === 'true';
    const invitation = input.invitationToken
      ? await getPendingInvitation(prisma, input.invitationToken)
      : null;

    if (!allowPublicRegistration && !invitation) {
      throw new Error("Une invitation d'entreprise valide est requise.");
    }
    if (invitation && invitation.email !== normalizedEmail) {
      throw new Error("Cette invitation n'est pas associée à cet email.");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      throw new Error('Email already registered');
    }

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.$transaction(async tx => {
      const created = await tx.user.create({
        data: {
          email: normalizedEmail,
          password: passwordHash,
          firstName: input.firstName,
          lastName: input.lastName,
          wallet: { create: {} },
        },
      });

      if (invitation) {
        await tx.organizationMember.create({
          data: {
            organizationId: invitation.organizationId,
            userId: created.id,
            role: invitation.role,
            status: 'ACTIVE',
          },
        });
        await tx.organizationInvitation.update({
          where: { id: invitation.id },
          data: { status: 'ACCEPTED', acceptedAt: new Date() },
        });
      }

      return created;
    });

    if (emailVerificationService) {
      try {
        await emailVerificationService.requestVerification(user.id, true);
      } catch (err) {
        app.log.warn({ err, userId: user.id }, 'Failed to send verification email');
      }
    }

    return generateAuthTokens(user);
  }

  async function login(
    input: LoginInput,
    deviceInfo?: { userAgent?: string; ipAddress?: string }
  ): Promise<AuthTokens> {
    await checkBruteForce(input.email);

    const user = await prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });

    if (!user || !user.password) {
      await recordFailedAttempt(input.email);
      throw new Error('Invalid credentials');
    }

    const isValid = await verifyPassword(input.password, user.password);

    if (!isValid) {
      await recordFailedAttempt(input.email);
      throw new Error('Invalid credentials');
    }

    if (!user.isActive) {
      throw new Error('Account deactivated');
    }

    await assertCorporateAccess(user);

    await clearFailedAttempts(input.email);

    return generateAuthTokens(user, deviceInfo);
  }

  async function refresh(rawRefreshToken: string): Promise<AuthTokens> {
    const tokenHash = hashToken(rawRefreshToken);

    const storedToken = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!storedToken || storedToken.revokedAt || storedToken.expiresAt < new Date()) {
      throw new Error('Invalid or expired refresh token');
    }

    await assertCorporateAccess(storedToken.user);

    const newRawRefreshToken = generateRefreshToken();
    const newTokenHash = hashToken(newRawRefreshToken);

    await prisma.$transaction([
      prisma.refreshToken.update({
        where: { id: storedToken.id },
        data: {
          revokedAt: new Date(),
          replacedByToken: newTokenHash,
        },
      }),
      prisma.refreshToken.create({
        data: {
          userId: storedToken.userId,
          tokenHash: newTokenHash,
          expiresAt: addDays(new Date(), REFRESH_TOKEN_TTL_DAYS),
        },
      }),
    ]);

    const accessToken = await app.jwt.sign(
      {
        sub: storedToken.user.id,
        email: storedToken.user.email,
        role: storedToken.user.role,
      },
      { expiresIn: `${ACCESS_TOKEN_TTL_MINUTES}m` }
    );

    return {
      accessToken,
      refreshToken: newRawRefreshToken,
      expiresIn: ACCESS_TOKEN_TTL_MINUTES * 60,
    };
  }

  async function logout(rawRefreshToken: string): Promise<void> {
    const tokenHash = hashToken(rawRefreshToken);

    await prisma.refreshToken.updateMany({
      where: { tokenHash },
      data: { revokedAt: new Date() },
    });
  }

  async function logoutAll(userId: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  return {
    register,
    login,
    refresh,
    logout,
    logoutAll,
    generateAuthTokens,
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
