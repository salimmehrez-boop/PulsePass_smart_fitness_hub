import { buildApp } from './app.js';

const PORT = Number(process.env.PORT ?? '3000');

async function bootstrap() {
  const app = await buildApp();

  try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    app.log.info(`PulsePass API running on http://localhost:${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

bootstrap();
