import { Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { createWallService } from '../services/wall.js';
import { getBullMQConnection, getWallArchiveQueue, type ArchiveWallJob } from '../lib/queue.js';

const ARCHIVE_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

let worker: Worker<ArchiveWallJob> | null = null;

export function startWallArchiveWorker(): void {
  const connection = getBullMQConnection();
  if (!connection) return;

  const prisma = new PrismaClient();
  const wallService = createWallService(prisma);
  const wallArchiveQueue = getWallArchiveQueue();

  worker = new Worker<ArchiveWallJob>(
    'wall-archive',
    async job => {
      const { eventId } = job.data;
      if (job.name === 'purge') {
        await wallService.purgeArchivedPosts(eventId);
      } else {
        await wallService.archiveEventWall(eventId);

        // Schedule hard purge 30 days after archiving
        await wallArchiveQueue?.add(
          'purge',
          { eventId },
          { jobId: `wall-purge:${eventId}`, delay: ARCHIVE_RETENTION_MS }
        );
      }
    },
    { connection, concurrency: 5 }
  );

  worker.on('failed', (job, err) => {
    console.error(`[wall-archive-worker] job ${job?.id} failed:`, err.message);
  });
}

export async function stopWallArchiveWorker(): Promise<void> {
  if (worker) {
    await worker.close();
    worker = null;
  }
}
