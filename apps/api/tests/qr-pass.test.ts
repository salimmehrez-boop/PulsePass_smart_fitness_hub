import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { generatePass, signQrPayload } from './helpers.js';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

async function registerUser(app: FastifyInstance, email: string, password = 'Password123') {
  const response = await app.inject({
    method: 'POST',
    url: '/auth/register',
    payload: { email, password },
  });

  expect(response.statusCode).toBe(201);
  return response.json() as { accessToken: string; refreshToken: string };
}

async function createUserWithRole(
  app: FastifyInstance,
  email: string,
  role: 'USER' | 'PARTNER' | 'ADMIN',
  password = 'Password123'
) {
  const hashedPassword = await bcrypt.hash(password, 10);
  return app.prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      role,
    },
  });
}

async function loginUser(app: FastifyInstance, email: string, password = 'Password123') {
  const response = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password },
  });

  expect(response.statusCode).toBe(200);
  return response.json() as { accessToken: string };
}

async function simulatePurchase(app: FastifyInstance, accessToken: string, packageId: string) {
  const response = await app.inject({
    method: 'POST',
    url: '/wallet/simulate',
    headers: { authorization: `Bearer ${accessToken}` },
    payload: { packageId },
  });

  expect(response.statusCode).toBe(200);
  return response.json() as { balance: number };
}

describe('Dynamic QR access pass', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  async function setupBooking() {
    const userEmail = uniqueEmail('qr-user');
    const { accessToken: userToken } = await registerUser(app, userEmail);
    await simulatePurchase(app, userToken, 'regular');

    const user = await app.prisma.user.findUnique({ where: { email: userEmail } });
    const facility = await app.prisma.facility.create({
      data: {
        partnerId: user!.id,
        name: 'Test Facility QR',
        address: '123 Rue du QR',
        latitude: 48.8566,
        longitude: 2.3522,
        slots: {
          create: {
            activityType: 'YOGA',
            startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
            capacity: 10,
            creditCost: 5,
          },
        },
      },
      include: { slots: true },
    });

    const bookingResponse = await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${userToken}` },
      payload: { slotId: facility.slots[0].id },
    });

    expect(bookingResponse.statusCode).toBe(201);
    const booking = bookingResponse.json() as { id: string };

    const partnerEmail = uniqueEmail('qr-partner');
    await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken: partnerToken } = await loginUser(app, partnerEmail);

    return { userToken, partnerToken, booking };
  }

  it('generates a signed access pass', async () => {
    const { userToken, booking } = await setupBooking();

    const pass = await generatePass(app, userToken, booking.id);

    expect(pass.payload).toContain(booking.id);
    expect(pass.signature).toBeTruthy();
    expect(pass.expiresAt).toBeTruthy();

    const expiresAt = new Date(pass.expiresAt).getTime();
    const now = Date.now();
    expect(expiresAt).toBeGreaterThan(now);
    expect(expiresAt).toBeLessThanOrEqual(now + 15_001);
  });

  it('checks in with a valid dynamic pass', async () => {
    const { userToken, partnerToken, booking } = await setupBooking();
    const pass = await generatePass(app, userToken, booking.id);

    const checkIn = await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: pass.payload, signature: pass.signature },
    });

    expect(checkIn.statusCode).toBe(200);
    const result = checkIn.json();
    expect(result.status).toBe('CHECKED_IN');
  });

  it('rejects check-in with an invalid signature', async () => {
    const { userToken, partnerToken, booking } = await setupBooking();
    const pass = await generatePass(app, userToken, booking.id);

    const checkIn = await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: pass.payload, signature: 'invalid' },
    });

    expect(checkIn.statusCode).toBe(400);
    expect(checkIn.json().error).toBe('Signature du pass invalide.');
  });

  it('rejects check-in with an expired pass', async () => {
    const { userToken: _userToken, partnerToken, booking } = await setupBooking();
    const expiredAt = Date.now() - 1000;
    const nonce = 'deadbeef';
    const payload = `${booking.id}:${expiredAt}:${nonce}`;
    const signature = signQrPayload(payload);

    const checkIn = await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload, signature },
    });

    expect(checkIn.statusCode).toBe(400);
    expect(checkIn.json().error).toBe('Ce pass a expiré.');
  });

  it('rejects check-in with a tampered payload', async () => {
    const { userToken, partnerToken, booking } = await setupBooking();
    const pass = await generatePass(app, userToken, booking.id);

    const tamperedPayload = pass.payload.replace(booking.id, `${booking.id}x`);

    const checkIn = await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: tamperedPayload, signature: pass.signature },
    });

    expect(checkIn.statusCode).toBe(400);
    expect(checkIn.json().error).toBe('Signature du pass invalide.');
  });

  it('refuses to generate a pass for a checked-in booking', async () => {
    const { userToken, partnerToken, booking } = await setupBooking();
    const pass = await generatePass(app, userToken, booking.id);

    await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: pass.payload, signature: pass.signature },
    });

    const secondPass = await app.inject({
      method: 'GET',
      url: `/bookings/${booking.id}/pass`,
      headers: { authorization: `Bearer ${userToken}` },
    });

    expect(secondPass.statusCode).toBe(400);
    expect(secondPass.json().error).toBe('Cette réservation est déjà validée.');
  });
});
