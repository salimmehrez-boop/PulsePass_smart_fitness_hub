import type { FastifyInstance } from 'fastify';

export async function healthRoutes(app: FastifyInstance) {
  app.get('/', async () => ({
    status: 'ok',
    service: 'pulsepass-api',
    version: '0.1.0',
    timestamp: new Date().toISOString(),
  }));

  app.get('/db', async () => {
    const result = await app.prisma.$queryRaw`SELECT 1 as connected`;
    return {
      status: 'ok',
      database: 'connected',
      result,
    };
  });
}
