import { buildApp } from './app.js';
import { startBadgeWorker, stopBadgeWorker } from './workers/badgeWorker.js';
import { startWallArchiveWorker, stopWallArchiveWorker } from './workers/wallArchiveWorker.js';
import {
  startCompleteActivitiesWorker,
  stopCompleteActivitiesWorker,
} from './workers/completeActivitiesWorker.js';

const PORT = Number(process.env.PORT ?? '3000');

async function bootstrap() {
  const app = await buildApp();

  startBadgeWorker();
  startWallArchiveWorker();
  startCompleteActivitiesWorker();

  const shutdown = async () => {
    await stopBadgeWorker();
    await stopWallArchiveWorker();
    await stopCompleteActivitiesWorker();
    await app.close();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  try {
    await app.listen({ port: PORT, host: '0.0.0.0' });
    app.log.info(`PulsePass API running on http://localhost:${PORT}`);
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

bootstrap();
