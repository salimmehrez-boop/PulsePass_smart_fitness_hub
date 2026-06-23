import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

function futureDate(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

const BASE_EVENT = {
  title: 'Registration Test Run',
  description: "Événement de test pour le flux d'inscription complet.",
  category: 'OFFICIAL_COMPETITION',
  level: 'INTERMEDIATE',
  activityType: 'RUNNING',
  address: 'Stade de France, Saint-Denis',
  latitude: 48.9244,
  longitude: 2.3601,
  capacity: 3,
  price: 0,
  startAt: futureDate(10),
  endAt: futureDate(11),
};

async function setupPartner(app: FastifyInstance) {
  const email = uniqEmail('reg-partner');
  const pw = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({ data: { email, password: pw, role: 'PARTNER' } });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { user, token: (res.json() as { accessToken: string }).accessToken };
}

async function setupUser(app: FastifyInstance) {
  const email = uniqEmail('reg-user');
  const pw = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({ data: { email, password: pw, role: 'USER' } });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { user, token: (res.json() as { accessToken: string }).accessToken };
}

async function createAndPublish(
  app: FastifyInstance,
  token: string,
  overrides: Record<string, unknown> = {}
) {
  const create = await app.inject({
    method: 'POST',
    url: '/events',
    headers: { authorization: `Bearer ${token}` },
    payload: { ...BASE_EVENT, ...overrides },
  });
  expect(create.statusCode).toBe(201);
  const { id } = create.json() as { id: string };
  await app.inject({
    method: 'POST',
    url: `/events/${id}/publish`,
    headers: { authorization: `Bearer ${token}` },
  });
  return id;
}

describe('Event registration — Sprint 4', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it('register for free event → CONFIRMED and registeredCount incremented', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: {},
    });

    expect(res.statusCode).toBe(201);
    const body = res.json() as { registration: { status: string }; clientSecret: null };
    expect(body.registration.status).toBe('CONFIRMED');
    expect(body.clientSecret).toBeNull();

    const event = await app.prisma.event.findUnique({ where: { id: eventId } });
    expect(event?.registeredCount).toBe(1);
  });

  it('register for paid event → PENDING_PAYMENT (Stripe not configured in test = no clientSecret)', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 2000 });

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: {},
    });

    expect(res.statusCode).toBe(201);
    const { registration } = res.json() as { registration: { status: string } };
    expect(registration.status).toBe('PENDING_PAYMENT');
  });

  it('register for event requiring medical cert → PENDING_DOCUMENTS', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { requiresMedical: true, price: 0 });

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: {},
    });

    expect(res.statusCode).toBe(201);
    const { registration } = res.json() as { registration: { status: string } };
    expect(registration.status).toBe('PENDING_DOCUMENTS');
  });

  it('duplicate registration returns 409', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: {},
    });
    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: {},
    });

    expect(res.statusCode).toBe(409);
  });

  it('register on full event → WAITLISTED', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0, capacity: 1 });

    // Fill the event
    const { token: u1 } = await setupUser(app);
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${u1}` },
      payload: {},
    });

    // Second user → waitlist
    const { token: u2 } = await setupUser(app);
    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${u2}` },
      payload: {},
    });

    expect(res.statusCode).toBe(201);
    const { registration } = res.json() as { registration: { status: string } };
    expect(registration.status).toBe('WAITLISTED');
  });

  it('event status becomes FULL when capacity reached', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0, capacity: 1 });

    const { token: u1 } = await setupUser(app);
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${u1}` },
      payload: {},
    });

    const event = await app.prisma.event.findUnique({ where: { id: eventId } });
    expect(event?.status).toBe('FULL');
  });

  it('get my registration', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: {},
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-registration`,
      headers: { authorization: `Bearer ${userToken}` },
    });
    expect(res.statusCode).toBe(200);
    const reg = res.json() as { status: string; eventId: string };
    expect(reg.status).toBe('CONFIRMED');
    expect(reg.eventId).toBe(eventId);
  });

  it('get my registration returns 404 when not registered', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken);

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-registration`,
      headers: { authorization: `Bearer ${userToken}` },
    });
    expect(res.statusCode).toBe(404);
  });

  it('cancel own registration → 204 and registeredCount decremented', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    const regRes = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: {},
    });
    const { registration } = regRes.json() as { registration: { id: string } };

    const delRes = await app.inject({
      method: 'DELETE',
      url: `/events/${eventId}/registrations/${registration.id}`,
      headers: { authorization: `Bearer ${userToken}` },
    });
    expect(delRes.statusCode).toBe(204);

    const event = await app.prisma.event.findUnique({ where: { id: eventId } });
    expect(event?.registeredCount).toBe(0);
    expect(event?.status).toBe('PUBLISHED');
  });

  it('cancel another user registration → 403', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: u1 } = await setupUser(app);
    const { token: u2 } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    const regRes = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${u1}` },
      payload: {},
    });
    const { registration } = regRes.json() as { registration: { id: string } };

    const res = await app.inject({
      method: 'DELETE',
      url: `/events/${eventId}/registrations/${registration.id}`,
      headers: { authorization: `Bearer ${u2}` },
    });
    expect(res.statusCode).toBe(403);
  });

  it('list registrations as organizer → 200 with all registrations', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: u1 } = await setupUser(app);
    const { token: u2 } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${u1}` },
      payload: {},
    });
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${u2}` },
      payload: {},
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/registrations`,
      headers: { authorization: `Bearer ${partnerToken}` },
    });
    expect(res.statusCode).toBe(200);
    const regs = res.json() as unknown[];
    expect(regs.length).toBe(2);
  });

  it('list registrations as non-organizer → 403', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: otherPartnerToken } = await setupPartner(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/registrations`,
      headers: { authorization: `Bearer ${otherPartnerToken}` },
    });
    expect(res.statusCode).toBe(403);
  });

  it('formAnswers stored in registration', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const { token: userToken } = await setupUser(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    const formAnswers = { tShirtSize: 'M', emergencyContact: '0612345678' };
    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${userToken}` },
      payload: { formAnswers },
    });
    expect(res.statusCode).toBe(201);

    const regRes = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-registration`,
      headers: { authorization: `Bearer ${userToken}` },
    });
    const reg = regRes.json() as { formAnswers: typeof formAnswers };
    expect(reg.formAnswers).toEqual(formAnswers);
  });

  it('register requires authentication → 401', async () => {
    const { token: partnerToken } = await setupPartner(app);
    const eventId = await createAndPublish(app, partnerToken, { price: 0 });

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      payload: {},
    });
    expect(res.statusCode).toBe(401);
  });
});
