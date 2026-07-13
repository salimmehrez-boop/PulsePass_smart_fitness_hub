import { OAuth2Client } from 'google-auth-library';
import appleSignin from 'apple-signin-auth';
import type { PrismaClient, User } from '@prisma/client';
import type { FastifyInstance } from 'fastify';
import { generateRefreshToken, hashToken } from '../lib/tokens.js';
import { addDays } from '../lib/dates.js';

const REFRESH_TOKEN_TTL_DAYS = 30;
const ACCESS_TOKEN_TTL_MINUTES = 15;

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export interface OAuthUserInfo {
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  providerId: string;
}

export interface OAuthInput {
  idToken: string;
  provider: 'GOOGLE' | 'APPLE';
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

async function verifyGoogleToken(idToken: string): Promise<OAuthUserInfo> {
  const ticket = await googleClient.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  const payload = ticket.getPayload();
  if (!payload?.email) {
    throw new Error('Invalid Google token');
  }

  return {
    email: payload.email,
    firstName: payload.given_name ?? null,
    lastName: payload.family_name ?? null,
    providerId: payload.sub,
  };
}

async function verifyAppleToken(idToken: string): Promise<OAuthUserInfo> {
  const payload = await appleSignin.verifyIdToken(idToken, {
    audience: process.env.APPLE_CLIENT_ID,
    ignoreExpiration: false,
  });

  if (!payload.email) {
    throw new Error('Invalid Apple token');
  }

  return {
    email: payload.email,
    firstName: null,
    lastName: null,
    providerId: payload.sub,
  };
}

export async function handleOAuth(
  app: FastifyInstance,
  prisma: PrismaClient,
  input: OAuthInput,
  deviceInfo?: { userAgent?: string; ipAddress?: string }
): Promise<OAuthTokens> {
  const userInfo =
    input.provider === 'GOOGLE'
      ? await verifyGoogleToken(input.idToken)
      : await verifyAppleToken(input.idToken);

  const normalizedEmail = userInfo.email.toLowerCase();

  let user: User | null = await prisma.user.findFirst({
    where: {
      OR: [
        { email: normalizedEmail },
        { provider: input.provider, providerId: userInfo.providerId },
      ],
    },
  });

  if (user && user.provider === 'EMAIL' && user.email === normalizedEmail) {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { provider: input.provider, providerId: userInfo.providerId },
    });
  }

  if (!user) {
    throw new Error("Compte introuvable. Utilisez d'abord votre invitation d'entreprise.");
  }

  if (user.role === 'USER') {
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
    if (!membership) throw new Error("Aucune éligibilité d'entreprise active.");
  }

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
    await prisma.device.create({
      data: {
        userId: user.id,
        platform: input.provider === 'APPLE' ? 'ios' : 'android',
        userAgent: deviceInfo.userAgent,
        ipAddress: deviceInfo.ipAddress,
      },
    });
  }

  return {
    accessToken,
    refreshToken: rawRefreshToken,
    expiresIn: ACCESS_TOKEN_TTL_MINUTES * 60,
  };
}
