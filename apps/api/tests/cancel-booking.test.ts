import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { generatePass } from './helpers.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

async function registerAndFund(
  app: FastifyInstance,
  email: string,
  packageId = 'regular'
): Promise<string> {
  const reg = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email, password: 'Password123' },
  });
  expect(reg.statusCode).toBe(201);
  const { accessToken } = reg.json() as { accessToken: string };

  const fund = await app.inject({
    method: 'POST',
    url: '/wallet/simulate',
    headers: { authorization: `Bearer ${accessToken}` },
    payload: { packageId },
  });
  expect(fund.statusCode).toBe(200);

  return accessToken;
}

async function createFutureSlot(app: FastifyInstance, partnerId: string, creditCost = 5) {
  const facility = await app.prisma.facility.create({
    data: {
      partnerId,
      name: `Salle-${Math.random().toString(36).slice(2)}`,
      address: '1 Rue du Test, Paris',
      latitude: 48.8566,
      longitude: 2.3522,
      slots: {
        create: {
          activityType: 'YOGA',
          startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
          endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
          capacity: 10,
          creditCost,
        },
      },
    },
    include: { slots: true },
  });
  return facility.slots[0];
}

async function bookSlot(app: FastifyInstance, accessToken: string, slotId: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/bookings',
    headers: { authorization: `Bearer ${accessToken}` },
    payload: { slotId },
  });
  expect(res.statusCode).toBe(201);
  return res.json() as { id: string; creditsDeducted: number };
}

describe('Booking cancellation', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('cancels a future booking and refunds credits', async () => {
    const email = uniqueEmail('cancel-ok');
    const token = await registerAndFund(app, email);
    const user = await app.prisma.user.findUnique({ where: { email } });
    const slot = await createFutureSlot(app, user!.id, 5);

    const booking = await bookSlot(app, token, slot.id);

    const walletBefore = await app.inject({
      method: 'GET',
      url: '/wallet',
      headers: { authorization: `Bearer ${token}` },
    });
    const balanceBefore = walletBefore.json().balance as number;

    const cancelRes = await app.inject({
      method: 'PATCH',
      url: `/bookings/${booking.id}/cancel`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(cancelRes.statusCode).toBe(200);
    expect(cancelRes.json().creditsRefunded).toBe(5);

    const walletAfter = await app.inject({
      method: 'GET',
      url: '/wallet',
      headers: { authorization: `Bearer ${token}` },
    });
    expect(walletAfter.json().balance).toBe(balanceBefore + 5);

    const cancelled = await app.prisma.booking.findUnique({ where: { id: booking.id } });
    expect(cancelled?.status).toBe('CANCELLED');
  });

  it('restores slot availability after cancellation', async () => {
    const email = uniqueEmail('cancel-slot');
    const token = await registerAndFund(app, email);
    const user = await app.prisma.user.findUnique({ where: { email } });

    const facility = await app.prisma.facility.create({
      data: {
        partnerId: user!.id,
        name: 'Salle-capacity-1',
        address: '1 Rue du Test, Paris',
        latitude: 48.8566,
        longitude: 2.3522,
        slots: {
          create: {
            activityType: 'PILATES',
            startAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
            endAt: new Date(Date.now() + 49 * 60 * 60 * 1000),
            capacity: 1,
            creditCost: 3,
          },
        },
      },
      include: { slots: true },
    });
    const slot = facility.slots[0];

    const booking = await bookSlot(app, token, slot.id);

    const fullSlot = await app.prisma.timeSlot.findUnique({ where: { id: slot.id } });
    expect(fullSlot?.status).toBe('FULL');

    await app.inject({
      method: 'PATCH',
      url: `/bookings/${booking.id}/cancel`,
      headers: { authorization: `Bearer ${token}` },
    });

    const openSlot = await app.prisma.timeSlot.findUnique({ where: { id: slot.id } });
    expect(openSlot?.status).toBe('OPEN');
    expect(openSlot?.currentBookings).toBe(0);
  });

  it('rejects cancellation by another user', async () => {
    const email1 = uniqueEmail('cancel-owner');
    const email2 = uniqueEmail('cancel-intruder');
    const token1 = await registerAndFund(app, email1);
    const token2 = await registerAndFund(app, email2);

    const user1 = await app.prisma.user.findUnique({ where: { email: email1 } });
    const slot = await createFutureSlot(app, user1!.id);
    const booking = await bookSlot(app, token1, slot.id);

    const res = await app.inject({
      method: 'PATCH',
      url: `/bookings/${booking.id}/cancel`,
      headers: { authorization: `Bearer ${token2}` },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error).toContain('appartient pas');
  });

  it('rejects cancellation of an already cancelled booking', async () => {
    const email = uniqueEmail('cancel-twice');
    const token = await registerAndFund(app, email);
    const user = await app.prisma.user.findUnique({ where: { email } });
    const slot = await createFutureSlot(app, user!.id);
    const booking = await bookSlot(app, token, slot.id);

    await app.inject({
      method: 'PATCH',
      url: `/bookings/${booking.id}/cancel`,
      headers: { authorization: `Bearer ${token}` },
    });

    const res = await app.inject({
      method: 'PATCH',
      url: `/bookings/${booking.id}/cancel`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error).toContain('déjà annulée');
  });

  it('rejects cancellation of a checked-in booking', async () => {
    const userEmail = uniqueEmail('cancel-checkin-user');
    const partnerEmail = uniqueEmail('cancel-checkin-partner');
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
    const booking = await bookSlot(app, userToken, slot.id);

    const pass = await generatePass(app, userToken, booking.id);
    await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: pass.payload, signature: pass.signature },
    });

    const res = await app.inject({
      method: 'PATCH',
      url: `/bookings/${booking.id}/cancel`,
      headers: { authorization: `Bearer ${userToken}` },
    });

    expect(res.statusCode).toBe(400);
    expect(res.json().error).toContain('check-in');
  });

  it('rejects cancellation without authentication', async () => {
    const res = await app.inject({
      method: 'PATCH',
      url: '/bookings/non-existent-id/cancel',
    });

    expect(res.statusCode).toBe(401);
  });
});
