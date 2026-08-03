import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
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

async function createFacility(app: FastifyInstance, partnerId: string, name: string) {
  return app.prisma.facility.create({
    data: {
      partnerId,
      name,
      address: '123 Rue du Test',
      latitude: 48.8566,
      longitude: 2.3522,
    },
  });
}

describe('Partner routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    global.fetch = vi.fn(() => Promise.resolve({ ok: true } as Response));
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns dashboard metrics for partner facilities', async () => {
    const partnerEmail = uniqueEmail('partner-dashboard');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);

    const facility = await createFacility(app, partner.id, 'Dashboard Facility');
    const slot = await app.prisma.timeSlot.create({
      data: {
        facilityId: facility.id,
        activityType: 'YOGA',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
        capacity: 10,
        creditCost: 5,
      },
    });

    const userEmail = uniqueEmail('partner-dashboard-user');
    const user = await createUserWithRole(app, userEmail, 'USER');
    await app.prisma.booking.create({
      data: {
        userId: user.id,
        slotId: slot.id,
        status: 'CHECKED_IN',
        creditsDeducted: 5,
        checkedInAt: new Date(),
      },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/partner/dashboard',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const dashboard = response.json();
    expect(dashboard.metrics).toHaveLength(1);
    expect(dashboard.metrics[0].facilityId).toBe(facility.id);
    expect(dashboard.metrics[0].checkedInBookings).toBe(1);
    expect(dashboard.metrics[0].revenueCredits).toBe(5);
  });

  it('lists partner slots', async () => {
    const partnerEmail = uniqueEmail('partner-slots');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);

    const facility = await createFacility(app, partner.id, 'Slots Facility');
    await app.prisma.timeSlot.create({
      data: {
        facilityId: facility.id,
        activityType: 'PADEL',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
        capacity: 8,
        creditCost: 4,
      },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/partner/slots',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const slots = response.json();
    expect(Array.isArray(slots)).toBe(true);
    expect(slots.length).toBeGreaterThanOrEqual(1);
    expect(slots[0].facilityId).toBe(facility.id);
  });

  it('creates a slot for an owned facility', async () => {
    const partnerEmail = uniqueEmail('partner-create-slot');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);
    const facility = await createFacility(app, partner.id, 'Create Slot Facility');

    const startAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const endAt = new Date(Date.now() + 49 * 60 * 60 * 1000);

    const response = await app.inject({
      method: 'POST',
      url: '/partner/slots',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        facilityId: facility.id,
        activityType: 'CROSSFIT',
        startAt: startAt.toISOString(),
        endAt: endAt.toISOString(),
        capacity: 12,
        creditCost: 6,
      },
    });

    expect(response.statusCode).toBe(201);
    const slot = response.json();
    expect(slot.activityType).toBe('CROSSFIT');
    expect(slot.capacity).toBe(12);
    expect(slot.creditCost).toBe(6);

    const employeeView = await app.inject({
      method: 'GET',
      url: `/facilities/${facility.id}/slots?status=OPEN&dateFrom=${encodeURIComponent(
        new Date().toISOString()
      )}`,
    });

    expect(employeeView.statusCode).toBe(200);
    expect(employeeView.json()).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: slot.id, status: 'OPEN' })])
    );

    const employeeEmail = uniqueEmail('employee-book-partner-slot');
    const employee = await createUserWithRole(app, employeeEmail, 'USER');
    await app.prisma.wallet.create({
      data: {
        userId: employee.id,
        balance: 20,
        employeeBalance: 20,
      },
    });
    const { accessToken: employeeToken } = await loginUser(app, employeeEmail);
    const bookingResponse = await app.inject({
      method: 'POST',
      url: '/bookings',
      headers: { authorization: `Bearer ${employeeToken}` },
      payload: { slotId: slot.id },
    });

    expect(bookingResponse.statusCode).toBe(201);
    expect(bookingResponse.json()).toEqual(
      expect.objectContaining({ status: 'CONFIRMED', creditsDeducted: 6 })
    );

    const partnerView = await app.inject({
      method: 'GET',
      url: '/partner/slots',
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(partnerView.statusCode).toBe(200);
    expect(partnerView.json()).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: slot.id, currentBookings: 1 })])
    );
  });

  it('rejects creating a slot for a facility owned by another partner', async () => {
    const partnerOneEmail = uniqueEmail('partner-slot-other-1');
    const partnerTwoEmail = uniqueEmail('partner-slot-other-2');
    const partnerOne = await createUserWithRole(app, partnerOneEmail, 'PARTNER');
    await createUserWithRole(app, partnerTwoEmail, 'PARTNER');
    const { accessToken: tokenTwo } = await loginUser(app, partnerTwoEmail);

    const facility = await createFacility(app, partnerOne.id, 'Protected Facility');

    const response = await app.inject({
      method: 'POST',
      url: '/partner/slots',
      headers: { authorization: `Bearer ${tokenTwo}` },
      payload: {
        facilityId: facility.id,
        activityType: 'YOGA',
        startAt: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
        endAt: new Date(Date.now() + 49 * 60 * 60 * 1000).toISOString(),
        capacity: 10,
        creditCost: 5,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error).toBe('Salle introuvable ou non autorisée.');
  });

  it('updates a slot', async () => {
    const partnerEmail = uniqueEmail('partner-update-slot');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);
    const facility = await createFacility(app, partner.id, 'Update Slot Facility');

    const slot = await app.prisma.timeSlot.create({
      data: {
        facilityId: facility.id,
        activityType: 'BOXING',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
        capacity: 10,
        creditCost: 5,
      },
    });

    const response = await app.inject({
      method: 'PATCH',
      url: `/partner/slots/${slot.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { creditCost: 7, capacity: 15 },
    });

    expect(response.statusCode).toBe(200);
    const updated = response.json();
    expect(updated.creditCost).toBe(7);
    expect(updated.capacity).toBe(15);
  });

  it('cancels a slot and refunds bookings', async () => {
    const partnerEmail = uniqueEmail('partner-cancel-slot');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);
    const facility = await createFacility(app, partner.id, 'Cancel Slot Facility');

    const userEmail = uniqueEmail('partner-cancel-user');
    const user = await createUserWithRole(app, userEmail, 'USER');
    const wallet = await app.prisma.wallet.create({
      data: { userId: user.id, balance: 20 },
    });

    const slot = await app.prisma.timeSlot.create({
      data: {
        facilityId: facility.id,
        activityType: 'DANCE',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
        capacity: 10,
        creditCost: 5,
      },
    });

    await app.prisma.booking.create({
      data: {
        userId: user.id,
        slotId: slot.id,
        status: 'CONFIRMED',
        creditsDeducted: 5,
      },
    });

    const response = await app.inject({
      method: 'DELETE',
      url: `/partner/slots/${slot.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(204);

    const updatedSlot = await app.prisma.timeSlot.findUnique({ where: { id: slot.id } });
    expect(updatedSlot?.status).toBe('CANCELLED');

    const updatedWallet = await app.prisma.wallet.findUnique({ where: { id: wallet.id } });
    expect(updatedWallet?.balance).toBe(25);

    const refundTransaction = await app.prisma.transaction.findFirst({
      where: { walletId: wallet.id, type: 'REFUND' },
    });
    expect(refundTransaction).toBeTruthy();
  });

  it('lists check-ins', async () => {
    const partnerEmail = uniqueEmail('partner-checkins');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);
    const facility = await createFacility(app, partner.id, 'CheckIn Facility');

    const userEmail = uniqueEmail('partner-checkin-user');
    const user = await createUserWithRole(app, userEmail, 'USER');
    const slot = await app.prisma.timeSlot.create({
      data: {
        facilityId: facility.id,
        activityType: 'MUSCULATION',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
        capacity: 10,
        creditCost: 3,
      },
    });

    await app.prisma.booking.create({
      data: {
        userId: user.id,
        slotId: slot.id,
        status: 'CHECKED_IN',
        creditsDeducted: 3,
        checkedInAt: new Date(),
      },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/partner/check-ins',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const checkIns = response.json();
    expect(Array.isArray(checkIns)).toBe(true);
    expect(checkIns.length).toBe(1);
    expect(checkIns[0].creditsDeducted).toBe(3);
  });

  it('lists payouts', async () => {
    const partnerEmail = uniqueEmail('partner-payouts');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);
    const facility = await createFacility(app, partner.id, 'Payout Facility');

    const userEmail = uniqueEmail('partner-payout-user');
    const user = await createUserWithRole(app, userEmail, 'USER');
    const slot = await app.prisma.timeSlot.create({
      data: {
        facilityId: facility.id,
        activityType: 'SWIMMING',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
        capacity: 10,
        creditCost: 8,
      },
    });

    const booking = await app.prisma.booking.create({
      data: {
        userId: user.id,
        slotId: slot.id,
        status: 'CHECKED_IN',
        creditsDeducted: 8,
        checkedInAt: new Date(),
      },
    });

    await app.prisma.gymPayable.create({
      data: {
        bookingId: booking.id,
        partnerId: partner.id,
        facilityId: facility.id,
        grossAmountMad: 8,
        commissionMad: 0,
        netAmountMad: 8,
        status: 'PAID',
        eligibleAt: new Date(),
        paidAt: new Date(),
      },
    });

    const response = await app.inject({
      method: 'GET',
      url: '/partner/payouts',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const payouts = response.json();
    expect(Array.isArray(payouts)).toBe(true);
    expect(payouts.length).toBe(1);
    expect(payouts[0].totalCredits).toBe(8);
    expect(payouts[0].checkedInBookings).toBe(1);
    expect(payouts[0].paidMad).toBe(8);
    expect(payouts[0].forecastMad).toBe(0);
  });

  it('lists and updates partner facilities', async () => {
    const partnerEmail = uniqueEmail('partner-facilities');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);
    const facility = await createFacility(app, partner.id, 'Settings Facility');

    const listResponse = await app.inject({
      method: 'GET',
      url: '/partner/facilities',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(listResponse.statusCode).toBe(200);
    const facilities = listResponse.json();
    expect(facilities.some((f: { id: string }) => f.id === facility.id)).toBe(true);

    const updateResponse = await app.inject({
      method: 'PATCH',
      url: `/partner/facilities/${facility.id}`,
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        description: 'Nouvelle description',
        geofencingRadius: 50,
        equipment: ['CARDIO', 'FREE_WEIGHTS'],
        amenities: ['SAUNA', 'PARKING'],
        superficie: 600,
      },
    });

    expect(updateResponse.statusCode).toBe(200);
    const updated = updateResponse.json();
    expect(updated.description).toBe('Nouvelle description');
    expect(updated.geofencingRadius).toBe(50);
    expect(updated.equipment).toEqual(['CARDIO', 'FREE_WEIGHTS']);
    expect(updated.amenities).toEqual(['SAUNA', 'PARKING']);
    expect(updated.superficie).toBe(600);
  });

  it('sends push notifications to members', async () => {
    const partnerEmail = uniqueEmail('partner-push');
    const partner = await createUserWithRole(app, partnerEmail, 'PARTNER');
    const { accessToken } = await loginUser(app, partnerEmail);
    const facility = await createFacility(app, partner.id, 'Push Facility');

    const userEmail = uniqueEmail('partner-push-user');
    const user = await createUserWithRole(app, userEmail, 'USER');
    const slot = await app.prisma.timeSlot.create({
      data: {
        facilityId: facility.id,
        activityType: 'YOGA',
        startAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        endAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
        capacity: 10,
        creditCost: 5,
      },
    });

    await app.prisma.booking.create({
      data: {
        userId: user.id,
        slotId: slot.id,
        status: 'CONFIRMED',
        creditsDeducted: 5,
      },
    });

    await app.prisma.device.create({
      data: {
        userId: user.id,
        pushToken: 'ExponentPushToken[test]',
        platform: 'ios',
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/partner/push',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        facilityId: facility.id,
        title: 'Offre spéciale',
        body: 'Venez essayer notre nouveau cours !',
      },
    });

    expect(response.statusCode).toBe(200);
    const result = response.json();
    expect(result.sent).toBe(1);
    expect(global.fetch).toHaveBeenCalled();
  });

  it('rejects partner access for regular users', async () => {
    const userEmail = uniqueEmail('partner-regular-user');
    await createUserWithRole(app, userEmail, 'USER');
    const { accessToken } = await loginUser(app, userEmail);

    const response = await app.inject({
      method: 'GET',
      url: '/partner/dashboard',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(403);
  });
});
