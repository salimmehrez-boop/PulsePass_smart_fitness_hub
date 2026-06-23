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
  title: 'Carpool Test Event',
  description: 'Test covoiturage.',
  category: 'OFFICIAL_COMPETITION',
  level: 'INTERMEDIATE',
  activityType: 'RUNNING',
  address: 'Lyon, France',
  latitude: 45.764,
  longitude: 4.8357,
  capacity: 20,
  price: 0,
  startAt: futureDate(7),
  endAt: futureDate(8),
};

const OFFER_PAYLOAD = {
  departureCity: 'Paris',
  departureAt: futureDate(6),
  seats: 3,
  acceptsBike: true,
  departureLatitude: 48.8566,
  departureLongitude: 2.3522,
};

async function setupUser(app: FastifyInstance, role: 'USER' | 'PARTNER' = 'USER') {
  const email = uniqEmail(`cp-${role.toLowerCase()}`);
  const pw = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({ data: { email, password: pw, role } });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { user, token: (res.json() as { accessToken: string }).accessToken };
}

async function createAndPublishEvent(app: FastifyInstance, token: string) {
  const create = await app.inject({
    method: 'POST',
    url: '/events',
    headers: { authorization: `Bearer ${token}` },
    payload: BASE_EVENT,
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

async function register(app: FastifyInstance, token: string, eventId: string) {
  const res = await app.inject({
    method: 'POST',
    url: `/events/${eventId}/register`,
    headers: { authorization: `Bearer ${token}` },
    payload: {},
  });
  expect(res.statusCode).toBe(201);
}

describe('Carpooling — Sprint 6', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it('confirmed participant can create a carpool offer', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: OFFER_PAYLOAD,
    });
    expect(res.statusCode).toBe(201);
    const offer = res.json() as {
      departureCity: string;
      seats: number;
      acceptsBike: boolean;
      departureLatitude: number;
    };
    expect(offer.departureCity).toBe('Paris');
    expect(offer.seats).toBe(3);
    expect(offer.acceptsBike).toBe(true);
    expect(offer.departureLatitude).toBe(48.8566);
  });

  it('organizer can create a carpool offer', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const eventId = await createAndPublishEvent(app, pToken);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${pToken}` },
      payload: { ...OFFER_PAYLOAD, seats: 2 },
    });
    expect(res.statusCode).toBe(201);
  });

  it('non-registered user gets 403 when creating offer', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: OFFER_PAYLOAD,
    });
    expect(res.statusCode).toBe(403);
  });

  it('GET /carpool lists offers ordered by departureAt', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: u1 } = await setupUser(app);
    const { token: u2 } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, u1, eventId);
    await register(app, u2, eventId);

    const later = futureDate(7);
    const earlier = futureDate(5);

    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${u1}` },
      payload: { ...OFFER_PAYLOAD, departureAt: later },
    });
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${u2}` },
      payload: { ...OFFER_PAYLOAD, departureAt: earlier },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${u1}` },
    });
    expect(res.statusCode).toBe(200);
    const offers = res.json() as { departureAt: string }[];
    expect(offers.length).toBeGreaterThanOrEqual(2);
    expect(new Date(offers[0].departureAt) <= new Date(offers[1].departureAt)).toBe(true);
  });

  it('GET /carpool filters by geo distance', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: u1 } = await setupUser(app);
    const { token: u2 } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, u1, eventId);
    await register(app, u2, eventId);

    // Offer near Paris
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${u1}` },
      payload: OFFER_PAYLOAD,
    });
    // Offer near Lyon
    await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${u2}` },
      payload: {
        ...OFFER_PAYLOAD,
        departureCity: 'Lyon',
        departureLatitude: 45.764,
        departureLongitude: 4.8357,
      },
    });

    // Passenger near Paris, max 50km
    const res = await app.inject({
      method: 'GET',
      url: `/events/${eventId}/carpool?lat=48.8566&lng=2.3522&maxDistanceKm=50`,
      headers: { authorization: `Bearer ${u1}` },
    });
    expect(res.statusCode).toBe(200);
    const offers = res.json() as { departureCity: string; distanceKm: number | null }[];
    expect(offers.length).toBe(1);
    expect(offers[0].departureCity).toBe('Paris');
    expect(offers[0].distanceKm).not.toBeNull();
  });

  it('driver can delete their own offer', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const create = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: OFFER_PAYLOAD,
    });
    const { id: offerId } = create.json() as { id: string };

    const del = await app.inject({
      method: 'DELETE',
      url: `/events/${eventId}/carpool/${offerId}`,
      headers: { authorization: `Bearer ${uToken}` },
    });
    expect(del.statusCode).toBe(204);
  });

  it("cannot delete another user's offer (403)", async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: u1 } = await setupUser(app);
    const { token: u2 } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, u1, eventId);
    await register(app, u2, eventId);

    const create = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${u1}` },
      payload: OFFER_PAYLOAD,
    });
    const { id: offerId } = create.json() as { id: string };

    const del = await app.inject({
      method: 'DELETE',
      url: `/events/${eventId}/carpool/${offerId}`,
      headers: { authorization: `Bearer ${u2}` },
    });
    expect(del.statusCode).toBe(403);
  });

  it('rejects invalid seats count (9 seats)', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { token: uToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, uToken, eventId);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${uToken}` },
      payload: { ...OFFER_PAYLOAD, seats: 9 },
    });
    expect(res.statusCode).toBe(400);
  });

  it('contact opens a conversation without exposing personal data', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const { user: driver, token: driverToken } = await setupUser(app);
    const { token: passengerToken } = await setupUser(app);
    const eventId = await createAndPublishEvent(app, pToken);
    await register(app, driverToken, eventId);
    await register(app, passengerToken, eventId);

    const create = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool`,
      headers: { authorization: `Bearer ${driverToken}` },
      payload: OFFER_PAYLOAD,
    });
    const { id: offerId } = create.json() as { id: string };

    const res = await app.inject({
      method: 'POST',
      url: `/events/${eventId}/carpool/${offerId}/contact`,
      headers: { authorization: `Bearer ${passengerToken}` },
      payload: { message: 'Bonjour, je cherche une place !' },
    });
    expect(res.statusCode).toBe(201);
    const { conversationId } = res.json() as { conversationId: string };
    expect(conversationId).toBeTruthy();

    // Verify conversation exists via the existing messaging endpoint
    const conv = await app.inject({
      method: 'GET',
      url: `/messages/conversations/${driver.id}`,
      headers: { authorization: `Bearer ${passengerToken}` },
    });
    expect(conv.statusCode).toBe(200);
    const messages = conv.json() as { content: string }[];
    expect(messages.length).toBe(1);
    expect(messages[0].content).toBe('Bonjour, je cherche une place !');
  });

  it('requires auth to list carpool offers', async () => {
    const { token: pToken } = await setupUser(app, 'PARTNER');
    const eventId = await createAndPublishEvent(app, pToken);
    const res = await app.inject({ method: 'GET', url: `/events/${eventId}/carpool` });
    expect(res.statusCode).toBe(401);
  });
});
