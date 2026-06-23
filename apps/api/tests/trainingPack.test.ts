import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';

function uniqueEmail(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}@pulsepass.app`;
}

async function createUser(app: FastifyInstance, email: string) {
  const hashed = await bcrypt.hash('Password123', 10);
  return app.prisma.user.create({ data: { email, password: hashed } });
}

async function loginUser(app: FastifyInstance, email: string) {
  const res = await app.inject({
    method: 'POST',
    url: '/auth/login',
    payload: { email, password: 'Password123' },
  });
  expect(res.statusCode).toBe(200);
  return (res.json() as { accessToken: string }).accessToken;
}

async function createEvent(app: FastifyInstance, organizerId: string) {
  const futureDate = (days: number) => {
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d;
  };

  return app.prisma.event.create({
    data: {
      organizerId,
      title: 'Semi-Marathon Test',
      description: 'Description test',
      category: 'OFFICIAL_COMPETITION',
      level: 'INTERMEDIATE',
      activityType: 'RUNNING',
      startAt: futureDate(60),
      endAt: futureDate(60),
      address: 'Lyon, France',
      latitude: 45.764,
      longitude: 4.835,
      capacity: 500,
      price: 0,
      status: 'PUBLISHED',
    },
  });
}

describe('TrainingPack — Sprint 7', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('subscribes to a training pack and returns 8 sessions', async () => {
    const email = uniqueEmail('tp-subscribe');
    const user = await createUser(app, email);
    const token = await loginUser(app, email);
    const event = await createEvent(app, user.id);

    const res = await app.inject({
      method: 'POST',
      url: `/events/${event.id}/training-pack/subscribe`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(201);
    const body = res.json() as { sessions: unknown[] };
    expect(body.sessions).toHaveLength(8);
  });

  it('rejects duplicate subscription with 409', async () => {
    const email = uniqueEmail('tp-double');
    const user = await createUser(app, email);
    const token = await loginUser(app, email);
    const event = await createEvent(app, user.id);

    await app.inject({
      method: 'POST',
      url: `/events/${event.id}/training-pack/subscribe`,
      headers: { authorization: `Bearer ${token}` },
    });

    const res = await app.inject({
      method: 'POST',
      url: `/events/${event.id}/training-pack/subscribe`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(409);
  });

  it('gets training pack with completion percentage', async () => {
    const email = uniqueEmail('tp-get');
    const user = await createUser(app, email);
    const token = await loginUser(app, email);
    const event = await createEvent(app, user.id);

    await app.inject({
      method: 'POST',
      url: `/events/${event.id}/training-pack/subscribe`,
      headers: { authorization: `Bearer ${token}` },
    });

    const res = await app.inject({
      method: 'GET',
      url: `/events/${event.id}/training-pack`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json() as { completionPct: number; sessions: unknown[] };
    expect(body.completionPct).toBe(0);
    expect(body.sessions).toHaveLength(8);
  });

  it('marks a session as completed', async () => {
    const email = uniqueEmail('tp-complete');
    const user = await createUser(app, email);
    const token = await loginUser(app, email);
    const event = await createEvent(app, user.id);

    const subRes = await app.inject({
      method: 'POST',
      url: `/events/${event.id}/training-pack/subscribe`,
      headers: { authorization: `Bearer ${token}` },
    });

    const sub = subRes.json() as { sessions: Array<{ id: string }> };
    const sessionId = sub.sessions[0].id;

    const res = await app.inject({
      method: 'POST',
      url: `/events/${event.id}/training-pack/sessions/${sessionId}/complete`,
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(200);
    const body = res.json() as { status: string };
    expect(body.status).toBe('COMPLETED');
  });

  it('rejects unauthenticated access to training pack', async () => {
    const res = await app.inject({
      method: 'GET',
      url: '/events/some-event-id/training-pack',
    });
    expect(res.statusCode).toBe(401);
  });

  it('returns 404 for training pack on non-existent event', async () => {
    const email = uniqueEmail('tp-404');
    await createUser(app, email);
    const token = await loginUser(app, email);

    const res = await app.inject({
      method: 'POST',
      url: '/events/non-existent-event-id/training-pack/subscribe',
      headers: { authorization: `Bearer ${token}` },
    });

    expect(res.statusCode).toBe(404);
  });
});
