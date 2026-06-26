import { createHmac, timingSafeEqual } from 'crypto';
import type { PrismaClient } from '@prisma/client';

export class PassError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'FORBIDDEN' | 'INVALID' | 'EXPIRED' | 'ALREADY_CHECKED_IN'
  ) {
    super(message);
    this.name = 'PassError';
  }
}

const PASS_TTL_MS = 60_000; // 60 seconds — client re-fetches every 30s for rotating QR

function passSecret(): string {
  const secret = process.env.PASS_SECRET;
  if (secret) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('PASS_SECRET environment variable must be set in production');
  }
  return 'dev-pass-secret-not-for-production';
}

interface PassClaims {
  r: string; // registrationId
  u: string; // userId
  e: string; // eventId
  exp: number; // unix ms
}

function sign(payload: string): string {
  return createHmac('sha256', passSecret()).update(payload).digest('base64url');
}

export function buildQrPayload(registrationId: string, userId: string, eventId: string): string {
  const claims: PassClaims = {
    r: registrationId,
    u: userId,
    e: eventId,
    exp: Date.now() + PASS_TTL_MS,
  };
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function verifyQrPayload(qrPayload: string): PassClaims {
  const dot = qrPayload.lastIndexOf('.');
  if (dot === -1) throw new PassError('Format de QR invalide.', 'INVALID');

  const payload = qrPayload.slice(0, dot);
  const sig = qrPayload.slice(dot + 1);
  const expected = sign(payload);

  // Timing-safe comparison
  const sigBuf = Buffer.from(sig, 'base64url');
  const expBuf = Buffer.from(expected, 'base64url');
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    throw new PassError('Signature invalide.', 'INVALID');
  }

  let claims: PassClaims;
  try {
    claims = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as PassClaims;
  } catch {
    throw new PassError('Payload corrompu.', 'INVALID');
  }

  if (Date.now() > claims.exp) {
    throw new PassError('Le QR code a expiré.', 'EXPIRED');
  }

  return claims;
}

export function createPassService(prisma: PrismaClient) {
  async function generatePass(userId: string, eventId: string) {
    const reg = await prisma.eventRegistration.findUnique({
      where: { eventId_userId: { eventId, userId } },
      include: {
        event: {
          select: {
            id: true,
            title: true,
            startAt: true,
            endAt: true,
            address: true,
            coverPhotoUrl: true,
            category: true,
            level: true,
          },
        },
        user: {
          select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true },
        },
      },
    });

    if (!reg) throw new PassError('Inscription introuvable.', 'NOT_FOUND');
    if (reg.status !== 'CONFIRMED') {
      throw new PassError(
        "Le pass n'est disponible que pour les inscriptions confirmées.",
        'FORBIDDEN'
      );
    }

    const qrPayload = buildQrPayload(reg.id, userId, eventId);
    const expiresAt = new Date(Date.now() + PASS_TTL_MS).toISOString();

    return {
      qrPayload,
      expiresAt,
      registration: {
        id: reg.id,
        status: reg.status,
        bibNumber: reg.bibNumber,
        waveGroup: reg.waveGroup,
        checkedInAt: reg.checkedInAt,
      },
      event: reg.event,
      holder: reg.user,
    };
  }

  async function checkIn(qrPayload: string, _partnerId: string, eventId: string) {
    // Verify signature + expiry
    const claims = verifyQrPayload(qrPayload);

    if (claims.e !== eventId) {
      throw new PassError('Ce pass ne correspond pas à cet événement.', 'INVALID');
    }

    // Verify partner is organizer of the event or admin
    const [reg, event] = await Promise.all([
      prisma.eventRegistration.findUnique({
        where: { id: claims.r },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
        },
      }),
      prisma.event.findUnique({ where: { id: eventId }, select: { organizerId: true } }),
    ]);

    if (!reg) throw new PassError('Inscription introuvable.', 'NOT_FOUND');
    if (!event) throw new PassError('Événement introuvable.', 'NOT_FOUND');

    // Ownership check done by route (PARTNER role + organizer guard)
    if (reg.userId !== claims.u || reg.eventId !== eventId) {
      throw new PassError('Données du pass incohérentes.', 'INVALID');
    }

    if (reg.status !== 'CONFIRMED') {
      throw new PassError("L'inscription n'est pas confirmée.", 'INVALID');
    }

    if (reg.checkedInAt) {
      return {
        alreadyCheckedIn: true,
        checkedInAt: reg.checkedInAt,
        registration: {
          id: reg.id,
          status: reg.status,
          bibNumber: reg.bibNumber,
          waveGroup: reg.waveGroup,
          checkedInAt: reg.checkedInAt,
        },
        user: reg.user,
      };
    }

    const updated = await prisma.eventRegistration.update({
      where: { id: reg.id },
      data: { checkedInAt: new Date() },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
      },
    });

    return {
      alreadyCheckedIn: false,
      checkedInAt: updated.checkedInAt,
      registration: {
        id: updated.id,
        status: updated.status,
        bibNumber: updated.bibNumber,
        waveGroup: updated.waveGroup,
        checkedInAt: updated.checkedInAt,
      },
      user: updated.user,
    };
  }

  return { generatePass, checkIn };
}

export type PassService = ReturnType<typeof createPassService>;
