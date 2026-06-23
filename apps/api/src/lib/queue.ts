import { Queue } from 'bullmq';

export interface EvaluateBadgesJob {
  userId: string;
}

// Plain connection options — BullMQ creates its own ioredis connection internally,
// avoiding the version conflict between the project's ioredis and BullMQ's bundled one.
// Disabled in test environment so tests use the synchronous fallback path.
function getConnectionOptions(): { url: string; maxRetriesPerRequest: null } | null {
  if (!process.env.REDIS_URL || process.env.NODE_ENV === 'test') return null;
  return { url: process.env.REDIS_URL, maxRetriesPerRequest: null };
}

let _badgeQueue: Queue<EvaluateBadgesJob> | null = null;

export function getBadgeQueue(): Queue<EvaluateBadgesJob> | null {
  const connection = getConnectionOptions();
  if (!connection) return null;
  if (!_badgeQueue) {
    _badgeQueue = new Queue<EvaluateBadgesJob>('badge-evaluation', { connection });
  }
  return _badgeQueue;
}

export function getBullMQConnection(): { url: string; maxRetriesPerRequest: null } | null {
  return getConnectionOptions();
}

export async function closeQueue(): Promise<void> {
  if (_badgeQueue) {
    await _badgeQueue.close();
    _badgeQueue = null;
  }
}
