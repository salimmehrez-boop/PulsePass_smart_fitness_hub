import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { generatePass } from './helpers.js';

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

describe('Booking routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('books an open slot and deducts credits', async () => {
    const email = uniqueEmail('booking');
    const { accessToken } = await registerUser(app, email);
    await simulatePurchase(app, accessToken, 'regular');

    const facility = await app.prisma.facility.create({
      data: {
        partnerId: (await app.prisma.user.findUnique({ where: { email } }))!.id,
        name: 'Test Facility Booking',
        address: '123 Rue du Test',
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

    const slot = facility.slots[0];

    const bookingResponse = await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { slotId: slot.id },
    });

    expect(bookingResponse.statusCode).toBe(201);
    const booking = bookingResponse.json();
    expect(booking.status).toBe('CONFIRMED');
    expect(booking.creditsDeducted).toBe(5);
    expect(booking.id).toBeTruthy();
    expect(booking.slot.id).toBe(slot.id);

    const walletResponse = await app.inject({
      method: 'GET',
      url: '/wallet',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(walletResponse.json()).toEqual({
      balance: 100,
      employerBalance: 0,
      employeeBalance: 100,
      promotionalBalance: 0,
    });

    const updatedSlot = await app.prisma.timeSlot.findUnique({
      where: { id: slot.id },
    });

    expect(updatedSlot?.currentBookings).toBe(1);

    const storedBooking = await app.prisma.booking.findUnique({
      where: { id: booking.id },
      include: { payable: true },
    });
    expect(storedBooking?.promotionalCreditsDeducted).toBe(5);
    expect(storedBooking?.employeeCreditsDeducted).toBe(0);
    expect(storedBooking?.cancellationDeadline).toBeTruthy();
    expect(storedBooking?.payable?.grossAmountMad).toBe(5);
    expect(storedBooking?.payable?.status).toBe('PENDING');

    const bookingDebits = await app.prisma.transaction.findMany({
      where: { bookingId: booking.id, type: 'DEBIT' },
    });
    expect(bookingDebits).toHaveLength(1);
    expect(bookingDebits[0]?.fundingSource).toBe('PROMOTIONAL');

    const duplicateResponse = await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { slotId: slot.id },
    });
    expect(duplicateResponse.statusCode).toBe(400);
    expect(duplicateResponse.json().error).toBe('Vous avez déjà réservé ce créneau.');
  });

  it('lists user bookings', async () => {
    const email = uniqueEmail('booking-list');
    const { accessToken } = await registerUser(app, email);
    await simulatePurchase(app, accessToken, 'starter');

    const facility = await app.prisma.facility.create({
      data: {
        partnerId: (await app.prisma.user.findUnique({ where: { email } }))!.id,
        name: 'Test Facility List',
        address: '123 Rue du Test',
        latitude: 48.8566,
        longitude: 2.3522,
        slots: {
          create: {
            activityType: 'PADEL',
            startAt: new Date(Date.now() + 48 * 60 * 60 * 1000),
            endAt: new Date(Date.now() + 49 * 60 * 60 * 1000),
            capacity: 4,
            creditCost: 3,
          },
        },
      },
      include: { slots: true },
    });

    await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { slotId: facility.slots[0].id },
    });

    const listResponse = await app.inject({
      method: 'GET',
      url: '/bookings',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(listResponse.statusCode).toBe(200);
    const bookings = listResponse.json();
    expect(Array.isArray(bookings)).toBe(true);
    expect(bookings.length).toBe(1);
    expect(bookings[0].slot.activityType).toBe('PADEL');
    expect(bookings[0].creditsDeducted).toBe(3);
  });

  it('rejects booking when credits are insufficient', async () => {
    const email = uniqueEmail('booking-poor');
    const { accessToken } = await registerUser(app, email);

    const facility = await app.prisma.facility.create({
      data: {
        partnerId: (await app.prisma.user.findUnique({ where: { email } }))!.id,
        name: 'Test Facility Poor',
        address: '123 Rue du Test',
        latitude: 48.8566,
        longitude: 2.3522,
        slots: {
          create: {
            activityType: 'CROSSFIT',
            startAt: new Date(Date.now() + 72 * 60 * 60 * 1000),
            endAt: new Date(Date.now() + 73 * 60 * 60 * 1000),
            capacity: 8,
            creditCost: 5,
          },
        },
      },
      include: { slots: true },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { slotId: facility.slots[0].id },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe('Crédits insuffisants.');
  });

  it('rejects booking when slot is full', async () => {
    const emailOne = uniqueEmail('booking-full-1');
    const emailTwo = uniqueEmail('booking-full-2');
    const userOne = await registerUser(app, emailOne);
    const userTwo = await registerUser(app, emailTwo);
    await simulatePurchase(app, userOne.accessToken, 'starter');
    await simulatePurchase(app, userTwo.accessToken, 'starter');

    const facility = await app.prisma.facility.create({
      data: {
        partnerId: (await app.prisma.user.findUnique({ where: { email: emailOne } }))!.id,
        name: 'Test Facility Full',
        address: '123 Rue du Test',
        latitude: 48.8566,
        longitude: 2.3522,
        slots: {
          create: {
            activityType: 'BOXING',
            startAt: new Date(Date.now() + 96 * 60 * 60 * 1000),
            endAt: new Date(Date.now() + 97 * 60 * 60 * 1000),
            capacity: 1,
            creditCost: 2,
          },
        },
      },
      include: { slots: true },
    });

    const slot = facility.slots[0];

    const firstResponse = await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${userOne.accessToken}` },
      payload: { slotId: slot.id },
    });

    expect(firstResponse.statusCode).toBe(201);

    const secondResponse = await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${userTwo.accessToken}` },
      payload: { slotId: slot.id },
    });

    expect(secondResponse.statusCode).toBe(400);
    expect(secondResponse.json().error).toBe('Ce créneau est complet.');
  });

  it('checks in a booking with a partner token', async () => {
    const userEmail = uniqueEmail('checkin-user');
    const { accessToken: userToken } = await registerUser(app, userEmail);
    await simulatePurchase(app, userToken, 'regular');

    const user = await app.prisma.user.findUnique({ where: { email: userEmail } });
    const facility = await app.prisma.facility.create({
      data: {
        partnerId: user!.id,
        name: 'Test Facility CheckIn',
        address: '123 Rue du Test',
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

    const partnerEmail = uniqueEmail('checkin-partner');
    await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken: partnerToken } = await loginUser(app, partnerEmail);

    const pass = await generatePass(app, userToken, booking.id);

    const checkInResponse = await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: pass.payload, signature: pass.signature },
    });

    expect(checkInResponse.statusCode).toBe(200);
    const result = checkInResponse.json();
    expect(result.status).toBe('CHECKED_IN');
    expect(result.checkedInAt).toBeTruthy();

    const updatedBooking = await app.prisma.booking.findUnique({
      where: { id: result.id },
    });
    expect(updatedBooking?.status).toBe('CHECKED_IN');
    expect(updatedBooking?.checkedInAt).toBeTruthy();
  });

  it('rejects check-in for a regular user', async () => {
    const userEmail = uniqueEmail('checkin-regular-user');
    const { accessToken: userToken } = await registerUser(app, userEmail);

    const response = await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${userToken}` },
      payload: { payload: 'some-token', signature: 'invalid-signature' },
    });

    expect(response.statusCode).toBe(403);
  });

  it('rejects duplicate check-in', async () => {
    const userEmail = uniqueEmail('checkin-dup-user');
    const { accessToken: userToken } = await registerUser(app, userEmail);
    await simulatePurchase(app, userToken, 'starter');

    const user = await app.prisma.user.findUnique({ where: { email: userEmail } });
    const facility = await app.prisma.facility.create({
      data: {
        partnerId: user!.id,
        name: 'Test Facility Dup',
        address: '123 Rue du Test',
        latitude: 48.8566,
        longitude: 2.3522,
        slots: {
          create: {
            activityType: 'DANCE',
            startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
            endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
            capacity: 10,
            creditCost: 2,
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

    const booking = bookingResponse.json() as { id: string };

    const partnerEmail = uniqueEmail('checkin-dup-partner');
    await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken: partnerToken } = await loginUser(app, partnerEmail);

    const pass = await generatePass(app, userToken, booking.id);

    await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: pass.payload, signature: pass.signature },
    });

    const duplicateResponse = await app.inject({
      method: 'POST',
      url: '/bookings/check-in',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { payload: pass.payload, signature: pass.signature },
    });

    expect(duplicateResponse.statusCode).toBe(400);
    expect(duplicateResponse.json().error).toBe('Cette réservation est déjà validée.');
  });
});
