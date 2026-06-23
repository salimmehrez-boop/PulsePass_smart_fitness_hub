import { getWallArchiveQueue } from './queue.js';

const ARCHIVE_DELAY_MS = 48 * 60 * 60 * 1000;

function jobId(eventId: string): string {
  return `wall-archive:${eventId}`;
}

export async function scheduleWallArchive(eventId: string, endAt: Date): Promise<void> {
  const queue = getWallArchiveQueue();
  if (!queue) return;

  const runAt = new Date(endAt.getTime() + ARCHIVE_DELAY_MS);
  const delay = Math.max(0, runAt.getTime() - Date.now());

  await queue.add('archive', { eventId }, { jobId: jobId(eventId), delay });
}

export async function cancelWallArchive(eventId: string): Promise<void> {
  const queue = getWallArchiveQueue();
  if (!queue) return;

  const existing = await queue.getJob(jobId(eventId));
  if (existing) {
    await existing.remove();
  }
}
