import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { buildApp } from '../src/app.js';
import type { FastifyInstance } from 'fastify';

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

describe('Wearable routes', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('lists wearable connections for a user', async () => {
    const email = uniqueEmail('wearable-list');
    const { accessToken } = await registerUser(app, email);

    const response = await app.inject({
      method: 'GET',
      url: '/wearables',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  it('connects a wearable provider', async () => {
    const email = uniqueEmail('wearable-connect');
    const { accessToken } = await registerUser(app, email);

    const response = await app.inject({
      method: 'POST',
      url: '/wearables',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        provider: 'APPLE_HEALTH',
        connected: true,
        scopes: ['steps', 'workouts'],
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.provider).toBe('APPLE_HEALTH');
    expect(body.connected).toBe(true);
    expect(body.scopes).toEqual(['steps', 'workouts']);
    expect(body.lastSyncedAt).not.toBeNull();
  });

  it('updates an existing wearable connection', async () => {
    const email = uniqueEmail('wearable-update');
    const { accessToken } = await registerUser(app, email);

    await app.inject({
      method: 'POST',
      url: '/wearables',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        provider: 'GOOGLE_HEALTH_CONNECT',
        connected: true,
        scopes: ['steps'],
      },
    });

    const response = await app.inject({
      method: 'POST',
      url: '/wearables',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        provider: 'GOOGLE_HEALTH_CONNECT',
        connected: false,
      },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.connected).toBe(false);
    expect(body.lastSyncedAt).toBeNull();
  });

  it('disconnects a wearable provider', async () => {
    const email = uniqueEmail('wearable-disconnect');
    const { accessToken } = await registerUser(app, email);

    await app.inject({
      method: 'POST',
      url: '/wearables',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        provider: 'FITBIT',
        connected: true,
      },
    });

    const deleteResponse = await app.inject({
      method: 'DELETE',
      url: '/wearables/FITBIT',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(deleteResponse.statusCode).toBe(204);

    const listResponse = await app.inject({
      method: 'GET',
      url: '/wearables',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    const connections = listResponse.json();
    expect(connections).toHaveLength(1);
    expect(connections[0].connected).toBe(false);
  });

  it('returns wearable stats for a date', async () => {
    const email = uniqueEmail('wearable-stats');
    const { accessToken } = await registerUser(app, email);

    const response = await app.inject({
      method: 'GET',
      url: '/wearables/stats?date=2026-06-22',
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.date).toBe('2026-06-22');
    expect(body.totals).toEqual({
      steps: 0,
      activeMinutes: 0,
      caloriesBurned: 0,
      workouts: 0,
      distanceMeters: 0,
    });
  });

  it('rejects invalid provider', async () => {
    const email = uniqueEmail('wearable-invalid');
    const { accessToken } = await registerUser(app, email);

    const response = await app.inject({
      method: 'POST',
      url: '/wearables',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        provider: 'UNKNOWN',
        connected: true,
      },
    });

    expect(response.statusCode).toBe(400);
  });

  it('syncs wearable data points and aggregates stats', async () => {
    const email = uniqueEmail('wearable-sync');
    const { accessToken } = await registerUser(app, email);
    const date = '2026-06-22';

    const syncResponse = await app.inject({
      method: 'POST',
      url: '/wearables/sync',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        points: [
          { provider: 'APPLE_HEALTH', date, metric: 'STEPS', value: 8432 },
          { provider: 'APPLE_HEALTH', date, metric: 'CALORIES_BURNED', value: 420 },
          { provider: 'APPLE_HEALTH', date, metric: 'WORKOUTS', value: 1 },
          { provider: 'GOOGLE_HEALTH_CONNECT', date, metric: 'STEPS', value: 2100 },
        ],
      },
    });

    expect(syncResponse.statusCode).toBe(200);
    expect(syncResponse.json()).toEqual({ synced: 4 });

    const statsResponse = await app.inject({
      method: 'GET',
      url: `/wearables/stats?date=${date}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(statsResponse.statusCode).toBe(200);
    const body = statsResponse.json();
    expect(body.date).toBe(date);
    expect(body.totals).toEqual({
      steps: 10532,
      activeMinutes: 0,
      caloriesBurned: 420,
      workouts: 1,
      distanceMeters: 0,
    });
    expect(body.sources.APPLE_HEALTH).toEqual({
      steps: 8432,
      activeMinutes: 0,
      caloriesBurned: 420,
      workouts: 1,
      distanceMeters: 0,
    });
    expect(body.sources.GOOGLE_HEALTH_CONNECT).toEqual({
      steps: 2100,
      activeMinutes: 0,
      caloriesBurned: 0,
      workouts: 0,
      distanceMeters: 0,
    });
  });

  it('updates existing data points on sync', async () => {
    const email = uniqueEmail('wearable-sync-update');
    const { accessToken } = await registerUser(app, email);
    const date = '2026-06-23';

    await app.inject({
      method: 'POST',
      url: '/wearables/sync',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        points: [{ provider: 'APPLE_HEALTH', date, metric: 'STEPS', value: 1000 }],
      },
    });

    await app.inject({
      method: 'POST',
      url: '/wearables/sync',
      headers: { authorization: `Bearer ${accessToken}` },
      payload: {
        points: [{ provider: 'APPLE_HEALTH', date, metric: 'STEPS', value: 2500 }],
      },
    });

    const statsResponse = await app.inject({
      method: 'GET',
      url: `/wearables/stats?date=${date}`,
      headers: { authorization: `Bearer ${accessToken}` },
    });

    expect(statsResponse.json().totals.steps).toBe(2500);
  });
});
