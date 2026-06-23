import { Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { createBadgeService } from '../services/badge.js';
import { createNotificationService } from '../services/notification.js';
import { getBullMQConnection, type EvaluateBadgesJob } from '../lib/queue.js';

let worker: Worker<EvaluateBadgesJob> | null = null;

export function startBadgeWorker(): void {
  const connection = getBullMQConnection();
  if (!connection) return;

  const prisma = new PrismaClient();
  const badgeService = createBadgeService(prisma);
  const notificationService = createNotificationService(prisma);

  worker = new Worker<EvaluateBadgesJob>(
    'badge-evaluation',
    async job => {
      const { userId } = job.data;
      const newBadges = await badgeService.evaluateBadges(userId);
      if (newBadges.length > 0) {
        await notificationService.sendBadgeNotifications(userId, newBadges);
      }
    },
    { connection, concurrency: 5 }
  );

  worker.on('failed', (job, err) => {
    console.error(`[badge-worker] job ${job?.id} failed:`, err.message);
  });
}

export async function stopBadgeWorker(): Promise<void> {
  if (worker) {
    await worker.close();
    worker = null;
  }
}
