import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqueEmail(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

function futureDate(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

const ROUTE_GEOJSON = {
  type: 'LineString',
  coordinates: [
    [2.3522, 48.8566],
    [2.355, 48.858],
    [2.36, 48.86],
  ],
};

const BASE_EVENT = {
  title: 'Detail Test Run',
  description: 'Un événement de test pour vérifier la fiche détaillée complète.',
  category: 'OFFICIAL_COMPETITION',
  level: 'INTERMEDIATE',
  activityType: 'RUNNING',
  address: 'Place de la République, 75011 Paris',
  latitude: 48.8676,
  longitude: 2.3634,
  capacity: 50,
  price: 1500,
  startAt: futureDate(10),
  endAt: futureDate(11),
};

async function setupPartner(app: FastifyInstance) {
  const email = uniqueEmail('detail-partner');
  const pw = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({ data: { email, password: pw, role: 'PARTNER' } });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { userId: user.id, token: (res.json() as { accessToken: string }).accessToken };
}

async function setupUser(app: FastifyInstance) {
  const email = uniqueEmail('detail-user');
  const pw = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({ data: { email, password: pw, role: 'USER' } });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { userId: user.id, token: (res.json() as { accessToken: string }).accessToken };
}

describe('Event detail — Sprint 3', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it('GET /events/:id returns full detail fields', async () => {
    const { token } = await setupPartner(app);
    const create = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${token}` },
      payload: BASE_EVENT,
    });
    expect(create.statusCode).toBe(201);
    const { id } = create.json() as { id: string };

    const res = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(res.statusCode).toBe(200);
    const body = res.json() as Record<string, unknown>;

    expect(body.id).toBe(id);
    expect(body.title).toBe(BASE_EVENT.title);
    expect(body.description).toBe(BASE_EVENT.description);
    expect(body.category).toBe(BASE_EVENT.category);
    expect(body.level).toBe(BASE_EVENT.level);
    expect(body.activityType).toBe(BASE_EVENT.activityType);
    expect(body.address).toBe(BASE_EVENT.address);
    expect(body.latitude).toBe(BASE_EVENT.latitude);
    expect(body.longitude).toBe(BASE_EVENT.longitude);
    expect(body.capacity).toBe(BASE_EVENT.capacity);
    expect(body.price).toBe(BASE_EVENT.price);
    expect(body.placesLeft).toBe(BASE_EVENT.capacity);
    expect(body.registeredCount).toBe(0);
    expect(body).toHaveProperty('waitlistCount');
    expect(body.waitlistCount).toBe(0);
    expect(body).toHaveProperty('routeGeoJson');
    expect(body).toHaveProperty('organizer');
  });

  it('GET /events/:id returns organizer info', async () => {
    const { token } = await setupPartner(app);
    const create = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${token}` },
      payload: BASE_EVENT,
    });
    const { id } = create.json() as { id: string };
    const res = await app.inject({ method: 'GET', url: `/events/${id}` });
    const { organizer } = res.json() as { organizer: Record<string, unknown> | null };
    expect(organizer).not.toBeNull();
    expect(organizer).toHaveProperty('id');
    expect(organizer).toHaveProperty('role');
  });

  it('GET /events/:id returns 404 for unknown ID', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/events/00000000-0000-0000-0000-000000000000',
    });
    expect(res.statusCode).toBe(404);
  });

  it('routeGeoJson is stored and returned correctly', async () => {
    const { token } = await setupPartner(app);
    const create = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${token}` },
      payload: { ...BASE_EVENT, routeGeoJson: ROUTE_GEOJSON },
    });
    expect(create.statusCode).toBe(201);
    const { id } = create.json() as { id: string };

    const res = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { routeGeoJson: typeof ROUTE_GEOJSON };
    expect(body.routeGeoJson).toEqual(ROUTE_GEOJSON);
  });

  it('routeGeoJson is null when not provided', async () => {
    const { token } = await setupPartner(app);
    const create = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${token}` },
      payload: BASE_EVENT,
    });
    const { id } = create.json() as { id: string };
    const res = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(res.statusCode).toBe(200);
    expect((res.json() as { routeGeoJson: unknown }).routeGeoJson).toBeNull();
  });

  it('waitlistCount reflects WAITLISTED registrations', async () => {
    const { token, userId: partnerId } = await setupPartner(app);
    const { userId: userId1 } = await setupUser(app);
    const { userId: userId2 } = await setupUser(app);

    const create = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${token}` },
      payload: { ...BASE_EVENT, capacity: 1 },
    });
    expect(create.statusCode).toBe(201);
    const { id } = create.json() as { id: string };

    // Seed waitlist registrations directly
    await app.prisma.eventRegistration.createMany({
      data: [
        { eventId: id, userId: userId1, status: 'WAITLISTED' },
        { eventId: id, userId: userId2, status: 'WAITLISTED' },
        { eventId: id, userId: partnerId, status: 'CONFIRMED' },
      ],
    });

    const res = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(res.statusCode).toBe(200);
    expect((res.json() as { waitlistCount: number }).waitlistCount).toBe(2);
  });

  it('placesLeft is 0 when registeredCount equals capacity', async () => {
    const { token } = await setupPartner(app);
    const create = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${token}` },
      payload: { ...BASE_EVENT, capacity: 3 },
    });
    const { id } = create.json() as { id: string };

    await app.prisma.event.update({ where: { id }, data: { registeredCount: 3 } });

    const res = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect((res.json() as { placesLeft: number }).placesLeft).toBe(0);
  });

  it('detail is accessible without authentication', async () => {
    const { token } = await setupPartner(app);
    const create = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${token}` },
      payload: BASE_EVENT,
    });
    const { id } = create.json() as { id: string };

    const res = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(res.statusCode).toBe(200);
  });
});
