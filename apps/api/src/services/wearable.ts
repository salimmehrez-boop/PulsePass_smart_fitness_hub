import type { PrismaClient, WearableProvider, WearableMetric } from '@prisma/client';
import { encryptOptional } from '../lib/encryption.js';

export interface WearableConnectionInput {
  provider: WearableProvider;
  connected: boolean;
  accessToken?: string;
  refreshToken?: string;
  scopes?: string[];
}

export interface WearableConnectionResponse {
  id: string;
  provider: WearableProvider;
  connected: boolean;
  scopes: string[];
  lastSyncedAt: string | null;
  createdAt: string;
}

export interface WearableDataPointInput {
  provider: WearableProvider;
  date: string;
  metric: WearableMetric;
  value: number;
  source?: string;
}

export interface WearableStats {
  steps: number;
  activeMinutes: number;
  caloriesBurned: number;
  workouts: number;
  distanceMeters: number;
}

export interface WearableStatsResponse {
  date: string;
  sources: Partial<Record<WearableProvider, WearableStats>>;
  totals: WearableStats;
}

export interface HealthScoreComponent {
  label: string;
  score: number;
  maxScore: number;
  value: number;
  goal: number;
  unit: string;
}

export interface HealthScoreResponse {
  score: number;
  level: 'EXCELLENT' | 'GOOD' | 'FAIR' | 'LOW';
  components: HealthScoreComponent[];
  periodDays: number;
  basedOnDays: number;
}

export interface WearableService {
  listConnections(userId: string): Promise<WearableConnectionResponse[]>;
  connect(userId: string, input: WearableConnectionInput): Promise<WearableConnectionResponse>;
  disconnect(userId: string, provider: WearableProvider): Promise<void>;
  syncDataPoints(userId: string, points: WearableDataPointInput[]): Promise<number>;
  getStats(userId: string, date: string): Promise<WearableStatsResponse>;
  getHealthScore(userId: string): Promise<HealthScoreResponse>;
}

function mapConnection(connection: {
  id: string;
  provider: WearableProvider;
  connected: boolean;
  scopes: unknown;
  lastSyncedAt: Date | null;
  createdAt: Date;
}): WearableConnectionResponse {
  return {
    id: connection.id,
    provider: connection.provider,
    connected: connection.connected,
    scopes: Array.isArray(connection.scopes) ? (connection.scopes as string[]) : [],
    lastSyncedAt: connection.lastSyncedAt?.toISOString() ?? null,
    createdAt: connection.createdAt.toISOString(),
  };
}

function emptyStats(): WearableStats {
  return {
    steps: 0,
    activeMinutes: 0,
    caloriesBurned: 0,
    workouts: 0,
    distanceMeters: 0,
  };
}

function addToStats(stats: WearableStats, metric: WearableMetric, value: number): void {
  switch (metric) {
    case 'STEPS':
      stats.steps += value;
      break;
    case 'ACTIVE_MINUTES':
      stats.activeMinutes += value;
      break;
    case 'CALORIES_BURNED':
      stats.caloriesBurned += value;
      break;
    case 'WORKOUTS':
      stats.workouts += value;
      break;
    case 'DISTANCE_METERS':
      stats.distanceMeters += value;
      break;
  }
}

export function createWearableService(prisma: PrismaClient): WearableService {
  return {
    async listConnections(userId) {
      const connections = await prisma.wearableConnection.findMany({
        where: { userId },
        orderBy: { provider: 'asc' },
      });

      return connections.map(mapConnection);
    },

    async connect(userId, input) {
      const existing = await prisma.wearableConnection.findUnique({
        where: { userId_provider: { userId, provider: input.provider } },
      });

      const data = {
        connected: input.connected,
        ...(input.accessToken !== undefined && { accessToken: encryptOptional(input.accessToken) }),
        ...(input.refreshToken !== undefined && { refreshToken: encryptOptional(input.refreshToken) }),
        ...(input.scopes !== undefined && { scopes: input.scopes }),
        lastSyncedAt: input.connected ? new Date() : null,
      };

      const connection = existing
        ? await prisma.wearableConnection.update({
            where: { userId_provider: { userId, provider: input.provider } },
            data,
          })
        : await prisma.wearableConnection.create({
            data: {
              userId,
              provider: input.provider,
              ...data,
            },
          });

      return mapConnection(connection);
    },

    async disconnect(userId, provider) {
      await prisma.wearableConnection.updateMany({
        where: { userId, provider },
        data: { connected: false, accessToken: null, refreshToken: null, lastSyncedAt: null },
      });
    },

    async syncDataPoints(userId, points) {
      if (points.length === 0) return 0;

      const operations = points.map(point =>
        prisma.wearableDataPoint.upsert({
          where: {
            userId_provider_date_metric: {
              userId,
              provider: point.provider,
              date: point.date,
              metric: point.metric,
            },
          },
          create: {
            userId,
            provider: point.provider,
            date: point.date,
            metric: point.metric,
            value: point.value,
            source: point.source,
          },
          update: {
            value: point.value,
            source: point.source,
          },
        })
      );

      await prisma.$transaction(operations);

      return points.length;
    },

    async getStats(userId, date) {
      const requestedDate = new Date(date);
      if (Number.isNaN(requestedDate.getTime())) {
        throw new WearableError('Date invalide.');
      }

      const dataPoints = await prisma.wearableDataPoint.findMany({
        where: { userId, date },
      });

      const sources: Partial<Record<WearableProvider, WearableStats>> = {};
      const totals = emptyStats();

      for (const point of dataPoints) {
        const providerStats = sources[point.provider] ?? emptyStats();
        addToStats(providerStats, point.metric, point.value);
        sources[point.provider] = providerStats;
        addToStats(totals, point.metric, point.value);
      }

      return {
        date: requestedDate.toISOString().split('T')[0],
        sources,
        totals,
      };
    },

    async getHealthScore(userId) {
      const PERIOD_DAYS = 7;
      const dates: string[] = [];
      for (let i = 0; i < PERIOD_DAYS; i++) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        dates.push(d.toISOString().split('T')[0]);
      }

      const rows = await prisma.wearableDataPoint.findMany({
        where: { userId, date: { in: dates } },
      });

      // Aggregate per day (max across providers to avoid double-counting)
      const byDay = new Map<string, WearableStats>();
      for (const row of rows) {
        const day = byDay.get(row.date) ?? emptyStats();
        // Take max across providers per metric per day
        switch (row.metric as WearableMetric) {
          case 'STEPS':
            day.steps = Math.max(day.steps, row.value);
            break;
          case 'ACTIVE_MINUTES':
            day.activeMinutes = Math.max(day.activeMinutes, row.value);
            break;
          case 'CALORIES_BURNED':
            day.caloriesBurned = Math.max(day.caloriesBurned, row.value);
            break;
          case 'WORKOUTS':
            day.workouts = Math.max(day.workouts, row.value);
            break;
          case 'DISTANCE_METERS':
            day.distanceMeters = Math.max(day.distanceMeters, row.value);
            break;
        }
        byDay.set(row.date, day);
      }

      const basedOnDays = byDay.size;

      if (basedOnDays === 0) {
        return {
          score: 0,
          level: 'LOW' as const,
          components: [],
          periodDays: PERIOD_DAYS,
          basedOnDays: 0,
        };
      }

      const totals = emptyStats();
      for (const day of byDay.values()) {
        totals.steps += day.steps;
        totals.activeMinutes += day.activeMinutes;
        totals.caloriesBurned += day.caloriesBurned;
        totals.workouts += day.workouts;
      }

      // Goals over the period
      const stepGoal = 8000 * basedOnDays;
      const activeGoal = 30 * basedOnDays;
      const calorieGoal = 500 * basedOnDays;
      const workoutGoal = Math.ceil((3 / 7) * basedOnDays);

      const clamp = (v: number) => Math.min(v, 1);
      const components: HealthScoreComponent[] = [
        {
          label: 'Pas quotidiens',
          score: Math.round(clamp(totals.steps / stepGoal) * 35),
          maxScore: 35,
          value: Math.round(totals.steps / basedOnDays),
          goal: 8000,
          unit: 'pas/jour',
        },
        {
          label: 'Minutes actives',
          score: Math.round(clamp(totals.activeMinutes / activeGoal) * 30),
          maxScore: 30,
          value: Math.round(totals.activeMinutes / basedOnDays),
          goal: 30,
          unit: 'min/jour',
        },
        {
          label: 'Calories brûlées',
          score: Math.round(clamp(totals.caloriesBurned / calorieGoal) * 20),
          maxScore: 20,
          value: Math.round(totals.caloriesBurned / basedOnDays),
          goal: 500,
          unit: 'kcal/jour',
        },
        {
          label: "Séances d'entraînement",
          score: Math.round(clamp(totals.workouts / workoutGoal) * 15),
          maxScore: 15,
          value: totals.workouts,
          goal: 3,
          unit: 'séances/semaine',
        },
      ];

      const score = components.reduce((s, c) => s + c.score, 0);
      const level = score >= 85 ? 'EXCELLENT' : score >= 65 ? 'GOOD' : score >= 40 ? 'FAIR' : 'LOW';

      return { score, level, components, periodDays: PERIOD_DAYS, basedOnDays };
    },
  };
}

export class WearableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'WearableError';
  }
}
