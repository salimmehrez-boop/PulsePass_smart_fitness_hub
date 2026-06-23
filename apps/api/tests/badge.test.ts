import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { generatePass } from './helpers.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

async function registerAndFund(app: FastifyInstance, email: string): Promise<string> {
  const reg = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email, password: 'Password123' },
  });
  expect(reg.statusCode).toBe(201);
  const { accessToken } = reg.json() as { accessToken: string };

  await app.inject({
    method: 'POST',
    url: '/wallet/simulate',
    headers: { authorization: `Bearer ${accessToken}` },
    payload: { packageId: 'regular' },
  });

  return accessToken;
}

async function createFutureSlot(app: FastifyInstance, partnerId: string) {
  const offset = Math.floor(Math.random() * 1000) + 24;
  const facility = await app.prisma.facility.create({
    data: {
      partnerId,
      name: `Badge-Salle-${Math.random().toString(36).slice(2)}`,
      address: '1 Rue Badge, Paris',
      latitude: 48.8566,
      longitude: 2.3522,
      slots: {
        create: {
          activityType: 'YOGA',
          startAt: new Date(Date.now() + offset * 60 * 60 * 1000),
          endAt: new Date(Date.now() + (offset + 1) * 60 * 60 * 1000),
          capacity: 20,
          creditCost: 1,
        },
      },
    },
    include: { slots: true },
  });
  return facility.slots[0];
}

async function performCheckin(
  app: FastifyInstance,
  userToken: string,
  partnerToken: string,
  slotId: string
): Promise<{ newBadges: { name: string }[] }> {
  const bookRes = await app.inject({
    method: 'POST',
    url: '/bookings',
    headers: { authorization: `Bearer ${userToken}` },
    payload: { slotId },
  });
  expect(bookRes.statusCode).toBe(201);
  const booking = bookRes.json() as { id: string };
  const pass = await generatePass(app, userToken, booking.id);

  const checkIn = await app.inject({
    method: 'POST',
    url: '/bookings/check-in',
    headers: { authorization: `Bearer ${partnerToken}` },
    payload: { payload: pass.payload, signature: pass.signature },
  });
  expect(checkIn.statusCode).toBe(200);
  return checkIn.json() as { newBadges: { name: string }[] };
}

describe('Badge routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();

    // Ensure required badges exist (test DB may not be seeded)
    await app.prisma.badge.deleteMany();
    await app.prisma.badge.createMany({
      data: [
        {
          name: 'Premier Pas',
          description: 'Effectuer son premier check-in',
          creditReward: 10,
          criteria: { type: 'CHECKIN_COUNT', value: 1 },
        },
        {
          name: 'Régulier',
          description: 'Effectuer 5 check-ins',
          creditReward: 25,
          criteria: { type: 'CHECKIN_COUNT', value: 5 },
        },
      ],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns empty earned list for a new user', async () => {
    const email = uniqueEmail('badge-new');
    const reg = await app.inject({
      method: 'POST',
      url: '/auth/register',
      payload: { email, password: 'Password123' },
    });
    const { accessToken } = reg.json() as { accessToken: string };

    const res = await app.inject({
      method: 'GET',
      url: '/badges',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(res.statusCode).toBe(200);
    const badges = res.json() as { earned: boolean }[];
    expect(Array.isArray(badges)).toBe(true);
    expect(badges.every(b => !b.earned)).toBe(true);
  });

  it('awards Premier Pas badge after first check-in', async () => {
    const userEmail = uniqueEmail('badge-premier-user');
    const partnerEmail = uniqueEmail('badge-premier-partner');

    const userToken = await registerAndFund(app, userEmail);

    const hashedPw = await bcrypt.hash('Password123', 10);
    await app.prisma.user.create({
      data: { email: partnerEmail, password: hashedPw, role: 'PARTNER' },
    });
    const partnerLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: partnerEmail, password: 'Password123' },
    });
    const { accessToken: partnerToken } = partnerLogin.json() as { accessToken: string };

    const user = await app.prisma.user.findUnique({ where: { email: userEmail } });
    const slot = await createFutureSlot(app, user!.id);

    const result = await performCheckin(app, userToken, partnerToken, slot.id);

    expect(result.newBadges.length).toBeGreaterThanOrEqual(1);
    expect(result.newBadges.some(b => b.name === 'Premier Pas')).toBe(true);

    const badgesRes = await app.inject({
      method: 'GET',
      url: '/badges',
      headers: { authorization: `Bearer ${userToken}` },
    });
    const badges = badgesRes.json() as { name: string; earned: boolean; earnedAt: string | null }[];
    const premierPas = badges.find(b => b.name === 'Premier Pas');
    expect(premierPas?.earned).toBe(true);
    expect(premierPas?.earnedAt).toBeTruthy();
  });

  it('does not re-award an already earned badge', async () => {
    const userEmail = uniqueEmail('badge-nodup-user');
    const partnerEmail = uniqueEmail('badge-nodup-partner');

    const userToken = await registerAndFund(app, userEmail);

    const hashedPw = await bcrypt.hash('Password123', 10);
    await app.prisma.user.create({
      data: { email: partnerEmail, password: hashedPw, role: 'PARTNER' },
    });
    const partnerLogin = await app.inject({
      method: 'POST',
      url: '/auth/login',
      payload: { email: partnerEmail, password: 'Password123' },
    });
    const { accessToken: partnerToken } = partnerLogin.json() as { accessToken: string };

    const user = await app.prisma.user.findUnique({ where: { email: userEmail } });

    const slot1 = await createFutureSlot(app, user!.id);
    const result1 = await performCheckin(app, userToken, partnerToken, slot1.id);
    expect(result1.newBadges.some(b => b.name === 'Premier Pas')).toBe(true);

    const slot2 = await createFutureSlot(app, user!.id);
    const result2 = await performCheckin(app, userToken, partnerToken, slot2.id);
    expect(result2.newBadges.every(b => b.name !== 'Premier Pas')).toBe(true);
  });

  it('requires authentication to list badges', async () => {
    const res = await app.inject({ method: 'GET', url: '/badges' });
    expect(res.statusCode).toBe(401);
  });
});
