import { Worker } from 'bullmq';
import { PrismaClient } from '@prisma/client';
import { createCasualActivityService } from '../services/casualActivity.js';
import { createSettlementService } from '../services/settlement.js';
import {
  getBullMQConnection,
  getCompleteActivitiesQueue,
  type CompleteActivitiesJob,
} from '../lib/queue.js';

let worker: Worker<CompleteActivitiesJob> | null = null;

export function startCompleteActivitiesWorker(): void {
  const connection = getBullMQConnection();
  if (!connection) return;

  const prisma = new PrismaClient();
  const casualActivityService = createCasualActivityService(prisma);
  const settlementService = createSettlementService(prisma);

  const queue = getCompleteActivitiesQueue();
  if (queue) {
    // Schedule repeating job every hour if not already scheduled
    queue
      .getRepeatableJobs()
      .then(jobs => {
        const exists = jobs.some(j => j.name === 'complete-expired');
        if (!exists) {
          queue.add('complete-expired', { _trigger: 'cron' }, { repeat: { every: 60 * 60 * 1000 } }).catch(() => {});
        }
      })
      .catch(() => {});
  }

  worker = new Worker<CompleteActivitiesJob>(
    'complete-activities',
    async () => {
      await casualActivityService.completeExpired();
      await settlementService.refresh();
    },
    { connection, concurrency: 1 }
  );

  worker.on('failed', (job, err) => {
    console.error(`[complete-activities-worker] job ${job?.id} failed:`, err.message);
  });
}

export async function stopCompleteActivitiesWorker(): Promise<void> {
  if (worker) {
    await worker.close();
    worker = null;
  }
}
