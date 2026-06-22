import fastify from 'fastify';
import { healthRoutes } from '../../src/routes/health.js';

export async function buildTestApp() {
  const app = fastify({ logger: false });
  await app.register(healthRoutes, { prefix: '/health' });
  return app;
}
