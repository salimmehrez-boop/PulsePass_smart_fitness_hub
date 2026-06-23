import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

async function createPartner(app: FastifyInstance) {
  const email = uniqueEmail('catalog-partner');
  const hashedPassword = await bcrypt.hash('Password123', 10);
  const user = await app.prisma.user.create({
    data: { email, password: hashedPassword, role: 'PARTNER' },
  });
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  return { user, accessToken: (res.json() as { accessToken: string }).accessToken };
}

function futureDate(daysFromNow: number) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

async function createAndPublish(
  app: FastifyInstance,
  token: string,
  overrides: Record<string, unknown> = {}
) {
  const base = {
    title: 'Catalog Test Event',
    description: 'Description suffisamment longue pour ce test de catalogue.',
    category: 'OFFICIAL_COMPETITION',
    level: 'INTERMEDIATE',
    activityType: 'RUNNING',
    address: '1 Place de la République, 75011 Paris',
    latitude: 48.8676,
    longitude: 2.3634,
    capacity: 100,
    price: 2000,
    startAt: futureDate(10),
    endAt: futureDate(11),
    ...overrides,
  };
  const create = await app.inject({
    method: 'POST',
    url: '/events',
    headers: { authorization: `Bearer ${token}` },
    payload: base,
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

describe('Event catalog — Sprint 2', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it('search by title returns matching events only', async () => {
    const { accessToken } = await createPartner(app);
    const uniqueWord = `UNIQUEWORD${Date.now()}`;
    await createAndPublish(app, accessToken, { title: `${uniqueWord} City Run` });
    await createAndPublish(app, accessToken, { title: 'Yoga au Lever du Soleil' });

    const res = await app.inject({
      method: 'GET',
      url: `/events?search=${uniqueWord}&status=PUBLISHED`,
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json() as { items: { title: string }[] };
    expect(items.length).toBeGreaterThanOrEqual(1);
    expect(items.every(e => e.title.includes(uniqueWord))).toBe(true);
  });

  it('search is case-insensitive', async () => {
    const { accessToken } = await createPartner(app);
    const uniqueWord = `CASETEST${Date.now()}`;
    await createAndPublish(app, accessToken, { title: `${uniqueWord} Trail Running` });

    const res = await app.inject({
      method: 'GET',
      url: `/events?search=${uniqueWord.toLowerCase()}&status=PUBLISHED`,
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json() as { items: { title: string }[] };
    expect(items.some(e => e.title.includes(uniqueWord))).toBe(true);
  });

  it('search by address returns events at that location', async () => {
    const { accessToken } = await createPartner(app);
    const uniqueAddr = `Stade Unique ${Date.now()}`;
    await createAndPublish(app, accessToken, { address: uniqueAddr });

    const res = await app.inject({
      method: 'GET',
      url: `/events?search=${encodeURIComponent(uniqueAddr)}&status=PUBLISHED`,
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json() as { items: { address: string }[] };
    expect(items.some(e => e.address.includes(uniqueAddr))).toBe(true);
  });

  it('sortBy=price returns events in ascending price order', async () => {
    const { accessToken } = await createPartner(app);
    await createAndPublish(app, accessToken, { price: 5000, category: 'SOCIAL_LEISURE' });
    await createAndPublish(app, accessToken, { price: 1000, category: 'SOCIAL_LEISURE' });
    await createAndPublish(app, accessToken, { price: 3000, category: 'SOCIAL_LEISURE' });

    const res = await app.inject({
      method: 'GET',
      url: '/events?sortBy=price&status=PUBLISHED&category=SOCIAL_LEISURE',
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json() as { items: { price: number }[] };
    for (let i = 1; i < items.length; i++) {
      expect(items[i].price).toBeGreaterThanOrEqual(items[i - 1].price);
    }
  });

  it('sortBy=popularity returns events by registeredCount descending', async () => {
    const { accessToken } = await createPartner(app);
    const id1 = await createAndPublish(app, accessToken, {});
    const id2 = await createAndPublish(app, accessToken, {});

    // Manually set registeredCounts to create a clear ordering
    await app.prisma.event.update({ where: { id: id1 }, data: { registeredCount: 80 } });
    await app.prisma.event.update({ where: { id: id2 }, data: { registeredCount: 5 } });

    const res = await app.inject({
      method: 'GET',
      url: '/events?sortBy=popularity&status=PUBLISHED',
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json() as { items: { registeredCount: number }[] };
    for (let i = 1; i < items.length; i++) {
      expect(items[i].registeredCount).toBeLessThanOrEqual(items[i - 1].registeredCount);
    }
  });

  it('sortBy=date returns events in chronological order', async () => {
    const { accessToken } = await createPartner(app);
    await createAndPublish(app, accessToken, { startAt: futureDate(30), endAt: futureDate(31) });
    await createAndPublish(app, accessToken, { startAt: futureDate(5), endAt: futureDate(6) });

    const res = await app.inject({
      method: 'GET',
      url: '/events?sortBy=date&status=PUBLISHED',
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json() as { items: { startAt: string }[] };
    for (let i = 1; i < items.length; i++) {
      expect(new Date(items[i].startAt).getTime()).toBeGreaterThanOrEqual(
        new Date(items[i - 1].startAt).getTime()
      );
    }
  });

  it('geo filter: events within radius are returned with distanceKm', async () => {
    const { accessToken } = await createPartner(app);
    // Paris centre
    await createAndPublish(app, accessToken, { latitude: 48.8566, longitude: 2.3522 });
    // Far away (Lyon)
    await createAndPublish(app, accessToken, { latitude: 45.764, longitude: 4.8357 });

    const res = await app.inject({
      method: 'GET',
      url: '/events?lat=48.8566&lng=2.3522&radiusKm=20&status=PUBLISHED',
    });
    expect(res.statusCode).toBe(200);
    const { items } = res.json() as { items: { latitude: number; distanceKm?: number }[] };
    // All returned items must be within 20km of Paris center
    expect(items.every(e => (e.distanceKm ?? 0) <= 20)).toBe(true);
    // distanceKm field should be present
    expect(items[0]).toHaveProperty('distanceKm');
  });

  it('geo filter: event in Lyon excluded when searching near Paris (20km)', async () => {
    const { accessToken } = await createPartner(app);
    const lyonEventId = await createAndPublish(app, accessToken, {
      latitude: 45.764,
      longitude: 4.8357,
      address: 'Place Bellecour, 69002 Lyon',
    });

    const res = await app.inject({
      method: 'GET',
      url: '/events?lat=48.8566&lng=2.3522&radiusKm=20&status=PUBLISHED',
    });
    const { items } = res.json() as { items: { id: string }[] };
    expect(items.some(e => e.id === lyonEventId)).toBe(false);
  });

  it('pagination: cursor returns next page without overlap', async () => {
    const { accessToken } = await createPartner(app);
    // Create 5 events with staggered dates
    for (let i = 0; i < 5; i++) {
      await createAndPublish(app, accessToken, {
        startAt: futureDate(15 + i),
        endAt: futureDate(16 + i),
      });
    }

    const page1 = await app.inject({
      method: 'GET',
      url: '/events?limit=3&status=PUBLISHED&sortBy=date',
    });
    expect(page1.statusCode).toBe(200);
    const { items: items1, nextCursor } = page1.json() as {
      items: { id: string }[];
      nextCursor: string | null;
    };
    expect(items1).toHaveLength(3);
    expect(nextCursor).not.toBeNull();

    const page2 = await app.inject({
      method: 'GET',
      url: `/events?limit=3&cursor=${nextCursor}&status=PUBLISHED&sortBy=date`,
    });
    expect(page2.statusCode).toBe(200);
    const { items: items2 } = page2.json() as { items: { id: string }[] };
    const ids1 = new Set(items1.map(e => e.id));
    expect(items2.every(e => !ids1.has(e.id))).toBe(true);
  });

  it('invalid sortBy value returns 400', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/events?sortBy=invalid',
    });
    expect(res.statusCode).toBe(400);
  });

  it('invalid limit value returns 400', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/events?limit=200',
    });
    expect(res.statusCode).toBe(400);
  });
});
