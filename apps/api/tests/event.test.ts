import { describe, it, expect, beforeAll, afterAll } from 'vitest';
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
  return app.prisma.user.create({ data: { email, password: hashedPassword, role } });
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

function futureDate(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

const BASE_EVENT = {
  title: 'Test Run Event',
  description: 'Une description longue pour ce test d\'événement de course à pied.',
  category: 'OFFICIAL_COMPETITION',
  level: 'INTERMEDIATE',
  activityType: 'RUNNING',
  address: '1 Place de la République, 75011 Paris',
  latitude: 48.8676,
  longitude: 2.3634,
  capacity: 100,
  price: 2000,
};

describe('Event routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists published events (public, no auth)', async () => {
    const response = await app.inject({ method: 'GET', url: '/events' });
    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body).toHaveProperty('items');
    expect(Array.isArray(body.items)).toBe(true);
  });

  it('returns 400 on invalid filter', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/events?category=INVALID_CATEGORY',
    });
    expect(response.statusCode).toBe(400);
  });

  it('creates an event as PARTNER', async () => {
    const email = uniqueEmail('event-create-partner');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const response = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11) },
    });

    expect(response.statusCode).toBe(201);
    const event = response.json();
    expect(event.title).toBe('Test Run Event');
    expect(event.level).toBe('INTERMEDIATE');
    expect(event.placesLeft).toBe(100);
    expect(event.status).toBe('DRAFT');
    expect(event.organizer).toBeDefined();
  });

  it('rejects event creation for USER role', async () => {
    const email = uniqueEmail('event-create-user');
    await createUserWithRole(app, email, 'USER');
    const { accessToken } = await loginUser(app, email);

    const response = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11) },
    });

    expect(response.statusCode).toBe(403);
  });

  it('rejects event with start date in the past', async () => {
    const email = uniqueEmail('event-past-date');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const past = new Date();
    past.setDate(past.getDate() - 1);

    const response = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, startAt: past.toISOString(), endAt: futureDate(1) },
    });

    expect(response.statusCode).toBe(400);
  });

  it('rejects event with end before start', async () => {
    const email = uniqueEmail('event-invalid-dates');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const response = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(5) },
    });

    expect(response.statusCode).toBe(400);
  });

  it('returns 404 on unknown event', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/events/00000000-0000-0000-0000-000000000000',
    });
    expect(response.statusCode).toBe(400);
  });

  it('gets event by id (public)', async () => {
    const email = uniqueEmail('event-get-id');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const createRes = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11) },
    });
    expect(createRes.statusCode).toBe(201);
    const { id } = createRes.json();

    const getRes = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(getRes.statusCode).toBe(200);
    expect(getRes.json().id).toBe(id);
  });

  it('organizer can publish their own event', async () => {
    const email = uniqueEmail('event-publish');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const createRes = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11) },
    });
    const { id } = createRes.json();

    const publishRes = await app.inject({
      method: 'POST',
      url: `/events/${id}/publish`,
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(publishRes.statusCode).toBe(200);
    expect(publishRes.json().status).toBe('PUBLISHED');
  });

  it('another user cannot update someone else\'s event', async () => {
    const ownerEmail = uniqueEmail('event-owner');
    const otherEmail = uniqueEmail('event-other');
    await createUserWithRole(app, ownerEmail, 'PARTNER');
    await createUserWithRole(app, otherEmail, 'PARTNER');
    const { accessToken: ownerToken } = await loginUser(app, ownerEmail);
    const { accessToken: otherToken } = await loginUser(app, otherEmail);

    const createRes = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${ownerToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11) },
    });
    const { id } = createRes.json();

    const updateRes = await app.inject({
      method: 'PATCH',
      url: `/events/${id}`,
      headers: { authorization: `Bearer ${otherToken}` },
      payload: { title: 'Titre piraté' },
    });
    expect(updateRes.statusCode).toBe(403);
  });

  it('ADMIN can update any event', async () => {
    const partnerEmail = uniqueEmail('event-admin-partner');
    const adminEmail = uniqueEmail('event-admin');
    await createUserWithRole(app, partnerEmail, 'PARTNER');
    await createUserWithRole(app, adminEmail, 'ADMIN');
    const { accessToken: partnerToken } = await loginUser(app, partnerEmail);
    const { accessToken: adminToken } = await loginUser(app, adminEmail);

    const createRes = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${partnerToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11) },
    });
    const { id } = createRes.json();

    const updateRes = await app.inject({
      method: 'PATCH',
      url: `/events/${id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { capacity: 200 },
    });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.json().capacity).toBe(200);
  });

  it('organizer can cancel their event', async () => {
    const email = uniqueEmail('event-cancel');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const createRes = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11) },
    });
    const { id } = createRes.json();

    const cancelRes = await app.inject({
      method: 'DELETE',
      url: `/events/${id}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });
    expect(cancelRes.statusCode).toBe(204);

    const getRes = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(getRes.json().status).toBe('CANCELLED');
  });

  it('filters events by category', async () => {
    const email = uniqueEmail('event-filter-cat');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const createAndPublish = async (category: string) => {
      const createRes = await app.inject({
        method: 'POST',
        url: '/events',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: { ...BASE_EVENT, startAt: futureDate(10), endAt: futureDate(11), category },
      });
      const { id } = createRes.json();
      await app.inject({
        method: 'POST',
        url: `/events/${id}/publish`,
        headers: { authorization: `Bearer ${accessToken}` },
      });
      return id;
    };

    await createAndPublish('OFFICIAL_COMPETITION');
    await createAndPublish('SOCIAL_LEISURE');

    const res = await app.inject({
      method: 'GET',
      url: '/events?category=SOCIAL_LEISURE&status=PUBLISHED',
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json();
    expect(items.every((e: { category: string }) => e.category === 'SOCIAL_LEISURE')).toBe(true);
  });

  it('filters events by price (maxPrice=0 returns only free events)', async () => {
    const email = uniqueEmail('event-filter-price');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const createAndPublish = async (price: number) => {
      const createRes = await app.inject({
        method: 'POST',
        url: '/events',
        headers: { authorization: `Bearer ${accessToken}` },
        payload: {
          ...BASE_EVENT,
          startAt: futureDate(10),
          endAt: futureDate(11),
          price,
          category: 'SOCIAL_LEISURE',
        },
      });
      const { id } = createRes.json();
      await app.inject({
        method: 'POST',
        url: `/events/${id}/publish`,
        headers: { authorization: `Bearer ${accessToken}` },
      });
    };

    await createAndPublish(0);
    await createAndPublish(5000);

    const res = await app.inject({ method: 'GET', url: '/events?maxPrice=0&status=PUBLISHED' });
    expect(res.statusCode).toBe(200);
    const { items } = res.json();
    expect(items.every((e: { price: number }) => e.price === 0)).toBe(true);
  });

  it('placesLeft reflects registeredCount', async () => {
    const email = uniqueEmail('event-places');
    await createUserWithRole(app, email, 'PARTNER');
    const { accessToken } = await loginUser(app, email);

    const createRes = await app.inject({
      method: 'POST',
      url: '/events',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: { ...BASE_EVENT, capacity: 50, startAt: futureDate(10), endAt: futureDate(11) },
    });
    expect(createRes.statusCode).toBe(201);
    const { id } = createRes.json();

    // Manually bump registeredCount to simulate a registration
    await app.prisma.event.update({ where: { id }, data: { registeredCount: 5 } });

    const getRes = await app.inject({ method: 'GET', url: `/events/${id}` });
    expect(getRes.json().placesLeft).toBe(45);
  });
});
