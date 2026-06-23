import type { PrismaClient } from '@prisma/client';
import { getBadgeQueue } from '../lib/queue.js';

export class TrainingPackError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT' | 'BAD_REQUEST' = 'BAD_REQUEST'
  ) {
    super(message);
    this.name = 'TrainingPackError';
  }
}

const WEEKLY_ACTIVITIES = [
  'Cardio léger',
  'Renforcement musculaire',
  'Récupération active',
  'Endurance',
  'Interval training',
  'Mobilité & étirements',
  'Force',
  'Séance de préparation finale',
] as const;

export function createTrainingPackService(prisma: PrismaClient) {
  async function subscribeToTrainingPack(userId: string, eventId: string) {
    const event = await prisma.event.findUnique({ where: { id: eventId } });
    if (!event) throw new TrainingPackError('Événement introuvable.', 'NOT_FOUND');
    if (new Date(event.startAt) < new Date()) {
      throw new TrainingPackError("Impossible de s'inscrire à un événement passé.", 'BAD_REQUEST');
    }

    const existing = await prisma.trainingPackSubscription.findUnique({
      where: { userId_eventId: { userId, eventId } },
    });
    if (existing) {
      throw new TrainingPackError('Vous êtes déjà inscrit à ce pack.', 'CONFLICT');
    }

    const subscription = await prisma.trainingPackSubscription.create({
      data: {
        userId,
        eventId,
        sessions: {
          create: WEEKLY_ACTIVITIES.map((activity, i) => ({
            weekNumber: i + 1,
            activity,
          })),
        },
      },
      include: { sessions: { orderBy: { weekNumber: 'asc' } } },
    });

    return subscription;
  }

  async function getTrainingPack(userId: string, eventId: string) {
    const subscription = await prisma.trainingPackSubscription.findUnique({
      where: { userId_eventId: { userId, eventId } },
      include: { sessions: { orderBy: { weekNumber: 'asc' } } },
    });
    if (!subscription) throw new TrainingPackError('Pack introuvable.', 'NOT_FOUND');

    const total = subscription.sessions.length;
    const completed = subscription.sessions.filter(s => s.status === 'COMPLETED').length;
    const completionPct = total > 0 ? Math.round((completed / total) * 100) : 0;

    return { ...subscription, completionPct };
  }

  async function markSessionComplete(userId: string, sessionId: string) {
    const session = await prisma.trainingPackSession.findUnique({
      where: { id: sessionId },
      include: { subscription: true },
    });
    if (!session) throw new TrainingPackError('Séance introuvable.', 'NOT_FOUND');
    if (session.subscription.userId !== userId) {
      throw new TrainingPackError("Vous n'êtes pas autorisé.", 'FORBIDDEN');
    }
    if (session.status === 'COMPLETED') {
      throw new TrainingPackError('Séance déjà complétée.', 'CONFLICT');
    }

    const updated = await prisma.trainingPackSession.update({
      where: { id: sessionId },
      data: { status: 'COMPLETED', completedAt: new Date() },
    });

    await checkCompletionAndAwardBadge(session.subscriptionId);

    return updated;
  }

  async function checkCompletionAndAwardBadge(subscriptionId: string) {
    const subscription = await prisma.trainingPackSubscription.findUnique({
      where: { id: subscriptionId },
      include: { sessions: true },
    });
    if (!subscription || subscription.status !== 'ACTIVE') return;

    const total = subscription.sessions.length;
    const completed = subscription.sessions.filter(s => s.status === 'COMPLETED').length;

    if (total > 0 && completed / total >= 0.8) {
      await prisma.trainingPackSubscription.update({
        where: { id: subscriptionId },
        data: { status: 'COMPLETED' },
      });

      const queue = getBadgeQueue();
      if (queue) {
        await queue.add('evaluate-badges', { userId: subscription.userId });
      }
    }
  }

  return {
    subscribeToTrainingPack,
    getTrainingPack,
    markSessionComplete,
    checkCompletionAndAwardBadge,
  };
}

export type TrainingPackService = ReturnType<typeof createTrainingPackService>;
