import { Queue } from 'bullmq';

export interface EvaluateBadgesJob {
  userId: string;
}

export interface ArchiveWallJob {
  eventId: string;
}

export interface TrainingPackReminderJob {
  subscriptionId: string;
}

export interface TrainingPackCompletionJob {
  subscriptionId: string;
}

export interface CompleteActivitiesJob {
  _trigger: 'cron';
}

export interface EventReminderJob {
  registrationId: string;
  eventId: string;
  userId: string;
  type: 'J7' | 'J1' | 'JOUR_J';
}

// Plain connection options — BullMQ creates its own ioredis connection internally,
// avoiding the version conflict between the project's ioredis and BullMQ's bundled one.
// Disabled in test environment so tests use the synchronous fallback path.
function getConnectionOptions(): { url: string; maxRetriesPerRequest: null } | null {
  if (!process.env.REDIS_URL || process.env.NODE_ENV === 'test') return null;
  return { url: process.env.REDIS_URL, maxRetriesPerRequest: null };
}

let _badgeQueue: Queue<EvaluateBadgesJob> | null = null;
let _wallArchiveQueue: Queue<ArchiveWallJob> | null = null;
let _trainingPackReminderQueue: Queue<TrainingPackReminderJob> | null = null;
let _trainingPackCompletionQueue: Queue<TrainingPackCompletionJob> | null = null;
let _completeActivitiesQueue: Queue<CompleteActivitiesJob> | null = null;
let _eventReminderQueue: Queue<EventReminderJob> | null = null;

export function getBadgeQueue(): Queue<EvaluateBadgesJob> | null {
  const connection = getConnectionOptions();
  if (!connection) return null;
  if (!_badgeQueue) {
    _badgeQueue = new Queue<EvaluateBadgesJob>('badge-evaluation', { connection });
  }
  return _badgeQueue;
}

export function getWallArchiveQueue(): Queue<ArchiveWallJob> | null {
  const connection = getConnectionOptions();
  if (!connection) return null;
  if (!_wallArchiveQueue) {
    _wallArchiveQueue = new Queue<ArchiveWallJob>('wall-archive', { connection });
  }
  return _wallArchiveQueue;
}

export function getTrainingPackReminderQueue(): Queue<TrainingPackReminderJob> | null {
  const connection = getConnectionOptions();
  if (!connection) return null;
  if (!_trainingPackReminderQueue) {
    _trainingPackReminderQueue = new Queue<TrainingPackReminderJob>('training-pack-reminder', {
      connection,
    });
  }
  return _trainingPackReminderQueue;
}

export function getTrainingPackCompletionQueue(): Queue<TrainingPackCompletionJob> | null {
  const connection = getConnectionOptions();
  if (!connection) return null;
  if (!_trainingPackCompletionQueue) {
    _trainingPackCompletionQueue = new Queue<TrainingPackCompletionJob>(
      'training-pack-completion',
      { connection }
    );
  }
  return _trainingPackCompletionQueue;
}

export function getCompleteActivitiesQueue(): Queue<CompleteActivitiesJob> | null {
  const connection = getConnectionOptions();
  if (!connection) return null;
  if (!_completeActivitiesQueue) {
    _completeActivitiesQueue = new Queue<CompleteActivitiesJob>('complete-activities', {
      connection,
    });
  }
  return _completeActivitiesQueue;
}

export function getEventReminderQueue(): Queue<EventReminderJob> | null {
  const connection = getConnectionOptions();
  if (!connection) return null;
  if (!_eventReminderQueue) {
    _eventReminderQueue = new Queue<EventReminderJob>('event-reminder', { connection });
  }
  return _eventReminderQueue;
}

export function getBullMQConnection(): { url: string; maxRetriesPerRequest: null } | null {
  return getConnectionOptions();
}

export async function closeQueue(): Promise<void> {
  if (_badgeQueue) {
    await _badgeQueue.close();
    _badgeQueue = null;
  }
  if (_wallArchiveQueue) {
    await _wallArchiveQueue.close();
    _wallArchiveQueue = null;
  }
  if (_trainingPackReminderQueue) {
    await _trainingPackReminderQueue.close();
    _trainingPackReminderQueue = null;
  }
  if (_trainingPackCompletionQueue) {
    await _trainingPackCompletionQueue.close();
    _trainingPackCompletionQueue = null;
  }
  if (_completeActivitiesQueue) {
    await _completeActivitiesQueue.close();
    _completeActivitiesQueue = null;
  }
  if (_eventReminderQueue) {
    await _eventReminderQueue.close();
    _eventReminderQueue = null;
  }
}
