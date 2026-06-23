import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { buildQrPayload, verifyQrPayload } from '../src/services/pass.js';

function uniqEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}
function futureDate(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

const BASE_EVENT = {
  title: 'Pass Test Event',
  description: 'Événement test pour le digital pass HMAC.',
  category: 'OFFICIAL_COMPETITION',
  level: 'INTERMEDIATE',
  activityType: 'RUNNING',
  address: 'Stade de France',
  latitude: 48.9244,
  longitude: 2.3601,
  capacity: 10,
  price: 0,
  startAt: futureDate(10),
  endAt: futureDate(11),
};

async function setupPartner(app: FastifyInstance) {
  const email = uniqEmail('pass-partner');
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
  const email = uniqEmail('pass-user');
  const pw = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({ data: { email, password: pw, role: 'USER' } });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { user, token: (res.json() as { accessToken: string }).accessToken };
}

async function createPublishedEvent(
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

describe('Digital pass — Sprint 5', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(async () => {
    await app.close();
  });

  // ── Unit: HMAC ──────────────────────────────────────────────────────────────

  it('buildQrPayload generates a verifiable payload', () => {
    const regId = 'reg-uuid-1';
    const userId = 'user-uuid-1';
    const eventId = 'event-uuid-1';

    const qr = buildQrPayload(regId, userId, eventId);
    const claims = verifyQrPayload(qr);

    expect(claims.r).toBe(regId);
    expect(claims.u).toBe(userId);
    expect(claims.e).toBe(eventId);
    expect(claims.exp).toBeGreaterThan(Date.now());
  });

  it('verifyQrPayload rejects tampered payload', () => {
    const qr = buildQrPayload('r', 'u', 'e');
    const [payload, sig] = qr.split('.');
    const tampered = `${payload}X.${sig}`;
    expect(() => verifyQrPayload(tampered)).toThrow();
  });

  it('verifyQrPayload rejects tampered signature', () => {
    const qr = buildQrPayload('r', 'u', 'e');
    const [payload, sig] = qr.split('.');
    const tampered = `${payload}.${sig}X`;
    expect(() => verifyQrPayload(tampered)).toThrow();
  });

  it('verifyQrPayload rejects expired payload', () => {
    // Build expired token by directly creating a payload with past exp
    const claims = { r: 'r', u: 'u', e: 'e', exp: Date.now() - 1000 };
    const payload = Buffer.from(JSON.stringify(claims)).toString('base64url');
    const { createHmac } = require('crypto');
    const sig = createHmac('sha256', 'dev-pass-secret-change-in-production')
      .update(payload)
      .digest('base64url');
    const qr = `${payload}.${sig}`;
    expect(() => verifyQrPayload(qr)).toThrow();
  });

  // ── Integration ──────────────────────────────────────────────────────────────

  it('GET /events/:id/my-pass returns pass data for CONFIRMED registration', async () => {
    const { token: pToken } = await setupPartner(app);
    const { token: uToken } = await setupUser(app);
    const eventId = await createPublishedEvent(app, pToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: {},
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-pass`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(200);

    const body = res.json() as {
      qrPayload: string;
      expiresAt: string;
      registration: { status: string };
      event: { id: string };
    };
    expect(body.qrPayload).toBeTruthy();
    expect(body.expiresAt).toBeTruthy();
    expect(body.registration.status).toBe('CONFIRMED');
    expect(body.event.id).toBe(eventId);
    expect(typeof body.qrPayload).toBe('string');
    expect(body.qrPayload.includes('.')).toBe(true);
  });

  it('GET /events/:id/my-pass returns 403 for PENDING_PAYMENT registration', async () => {
    const { token: pToken } = await setupPartner(app);
    const { token: uToken } = await setupUser(app);
    const eventId = await createPublishedEvent(app, pToken, { price: 2000 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: {},
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-pass`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(403);
  });

  it('GET /events/:id/my-pass returns 404 when not registered', async () => {
    const { token: pToken } = await setupPartner(app);
    const { token: uToken } = await setupUser(app);
    const eventId = await createPublishedEvent(app, pToken);

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-pass`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(res.statusCode).toBe(404);
  });

  it('POST /events/:id/check-in succeeds and sets checkedInAt', async () => {
    const { token: pToken } = await setupPartner(app);
    const { token: uToken } = await setupUser(app);
    const eventId = await createPublishedEvent(app, pToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: {},
    });

    const passRes = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-pass`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    const { qrPayload } = passRes.json() as { qrPayload: string };

    const checkInRes = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/check-in`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { qrPayload },
    });
    expect(checkInRes.statusCode).toBe(200);

    const result = checkInRes.json() as {
      alreadyCheckedIn: boolean;
      checkedInAt: string;
      user: { id: string };
    };
    expect(result.alreadyCheckedIn).toBe(false);
    expect(result.checkedInAt).toBeTruthy();
  });

  it('POST /events/:id/check-in is idempotent (already checked in)', async () => {
    const { token: pToken } = await setupPartner(app);
    const { token: uToken } = await setupUser(app);
    const eventId = await createPublishedEvent(app, pToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: {},
    });

    const passRes = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-pass`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    const { qrPayload } = passRes.json() as { qrPayload: string };

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/check-in`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { qrPayload },
    });
    const second = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/check-in`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { qrPayload },
    });

    expect(second.statusCode).toBe(200);
    expect((second.json() as { alreadyCheckedIn: boolean }).alreadyCheckedIn).toBe(true);
  });

  it('POST /events/:id/check-in rejects invalid QR', async () => {
    const { token: pToken } = await setupPartner(app);
    const eventId = await createPublishedEvent(app, pToken, { price: 0 });

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/check-in`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { qrPayload: 'invalid.qrpayload' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('POST /events/:id/check-in rejects non-organizer (403)', async () => {
    const { token: pToken } = await setupPartner(app);
    const { token: otherToken } = await setupPartner(app);
    const { token: uToken } = await setupUser(app);
    const eventId = await createPublishedEvent(app, pToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/register`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: {},
    });
    const passRes = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/my-pass`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    const { qrPayload } = passRes.json() as { qrPayload: string };

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/check-in`,
      headers: { authorization: `Bearer ${otherToken}` },
      payload: { qrPayload },
    });
    expect(res.statusCode).toBe(403);
  });

  it('QR payload encodes eventId and is rejected for wrong event', async () => {
    const { token: pToken } = await setupPartner(app);
    const { token: uToken } = await setupUser(app);
    const eventId1 = await createPublishedEvent(app, pToken, { price: 0 });
    const eventId2 = await createPublishedEvent(app, pToken, { price: 0 });

    await app.inject({
      method: 'POST',
      url: `/events/${eventId1}/register`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: {},
    });
    const passRes = await app.inject({
      method: 'GET',
      url: `/events/${eventId1}/my-pass`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    const { qrPayload } = passRes.json() as { qrPayload: string };

    // Try to use pass for event1 at check-in for event2
    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId2}/check-in`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { qrPayload },
    });
    expect(res.statusCode).toBe(400);
  });

  it('GET my-pass requires authentication', async () => {
    const { token: pToken } = await setupPartner(app);
    const eventId = await createPublishedEvent(app, pToken);
    const res = await app.inject({ method: 'GET', url: `/events/${eventId}/my-pass` });
    expect(res.statusCode).toBe(401);
  });
});
