import { describe, it, expect } from 'vitest';
import { buildTestApp } from './helpers/app.js';

describe('Health routes', () => {
  it('returns ok status', async () => {
    const app = await buildTestApp();
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toMatchObject({
      status: 'ok',
      service: 'pulsepass-api',
    });
  });
});
