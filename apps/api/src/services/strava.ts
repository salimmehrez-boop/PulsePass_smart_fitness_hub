import type { PrismaClient } from '@prisma/client';
import { encrypt, decryptOptional } from '../lib/encryption.js';

export class StravaError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_CONNECTED' | 'API_ERROR' | 'INVALID_TOKEN' | 'NOT_FOUND'
  ) {
    super(message);
    this.name = 'StravaError';
  }
}

const STRAVA_AUTH_URL = 'https://www.strava.com/oauth/authorize';
const STRAVA_TOKEN_URL = 'https://www.strava.com/oauth/token';
const STRAVA_API_BASE = 'https://www.strava.com/api/v3';

function stravaClientId() {
  return process.env.STRAVA_CLIENT_ID ?? '';
}
function stravaClientSecret() {
  return process.env.STRAVA_CLIENT_SECRET ?? '';
}
function stravaCallbackUrl() {
  return process.env.STRAVA_CALLBACK_URL ?? 'http://localhost:3000/strava/callback';
}
function stravaVerifyToken() {
  return process.env.STRAVA_VERIFY_TOKEN ?? 'pulsepass-strava-verify';
}

interface StravaTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  athlete: { id: number; firstname: string; lastname: string };
}

interface StravaActivity {
  id: number;
  start_date: string;
  distance: number;
  moving_time: number;
  calories: number;
  type: string;
}

async function refreshStravaToken(prisma: PrismaClient, userId: string): Promise<string> {
  const conn = await prisma.wearableConnection.findUnique({
    where: { userId_provider: { userId, provider: 'STRAVA' } },
  });
  if (!conn || !conn.refreshToken) {
    throw new StravaError('Compte Strava non connecté.', 'NOT_CONNECTED');
  }

  const scopes = conn.scopes as unknown as { expiresAt?: number } | null;
  const expiresAt = (scopes as { expiresAt?: number } | null)?.expiresAt ?? 0;

  // Token still valid for 5 min buffer
  if (expiresAt > Date.now() / 1000 + 300 && conn.accessToken) {
    return decryptOptional(conn.accessToken) ?? conn.accessToken;
  }

  const res = await fetch(STRAVA_TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: stravaClientId(),
      client_secret: stravaClientSecret(),
      grant_type: 'refresh_token',
      refresh_token: decryptOptional(conn.refreshToken) ?? conn.refreshToken,
    }),
  });

  if (!res.ok) {
    throw new StravaError('Impossible de rafraîchir le token Strava.', 'INVALID_TOKEN');
  }

  const data = (await res.json()) as StravaTokenResponse;

  await prisma.wearableConnection.update({
    where: { userId_provider: { userId, provider: 'STRAVA' } },
    data: {
      accessToken: encrypt(data.access_token),
      refreshToken: encrypt(data.refresh_token),
      scopes: { expiresAt: data.expires_at } as object,
      lastSyncedAt: new Date(),
    },
  });

  return data.access_token;
}

export function createStravaService(prisma: PrismaClient) {
  function getAuthUrl(state: string) {
    const params = new URLSearchParams({
      client_id: stravaClientId(),
      redirect_uri: stravaCallbackUrl(),
      response_type: 'code',
      approval_prompt: 'auto',
      scope: 'read,activity:read_all',
      state,
    });
    return `${STRAVA_AUTH_URL}?${params.toString()}`;
  }

  async function handleCallback(code: string, userId: string) {
    const res = await fetch(STRAVA_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client_id: stravaClientId(),
        client_secret: stravaClientSecret(),
        code,
        grant_type: 'authorization_code',
      }),
    });

    if (!res.ok) {
      throw new StravaError('Échange de code Strava échoué.', 'INVALID_TOKEN');
    }

    const data = (await res.json()) as StravaTokenResponse;

    await prisma.wearableConnection.upsert({
      where: { userId_provider: { userId, provider: 'STRAVA' } },
      create: {
        userId,
        provider: 'STRAVA',
        connected: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        scopes: { expiresAt: data.expires_at } as object,
        lastSyncedAt: new Date(),
      },
      update: {
        connected: true,
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        scopes: { expiresAt: data.expires_at } as object,
        lastSyncedAt: new Date(),
      },
    });

    return {
      athleteId: data.athlete.id,
      name: `${data.athlete.firstname} ${data.athlete.lastname}`,
    };
  }

  async function syncActivities(userId: string, perPage = 30) {
    const accessToken = await refreshStravaToken(prisma, userId);

    const res = await fetch(
      `${STRAVA_API_BASE}/athlete/activities?per_page=${perPage}&after=${Math.floor((Date.now() - 30 * 86400_000) / 1000)}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    if (!res.ok) {
      throw new StravaError('Erreur lors de la récupération des activités Strava.', 'API_ERROR');
    }

    const activities = (await res.json()) as StravaActivity[];
    let synced = 0;

    for (const act of activities) {
      const date = act.start_date.slice(0, 10);

      const points: { metric: string; value: number }[] = [
        { metric: 'WORKOUTS', value: 1 },
        { metric: 'DISTANCE_METERS', value: act.distance },
        { metric: 'ACTIVE_MINUTES', value: Math.round(act.moving_time / 60) },
      ];
      if (act.calories > 0) {
        points.push({ metric: 'CALORIES_BURNED', value: Math.round(act.calories) });
      }

      for (const { metric, value } of points) {
        await prisma.wearableDataPoint.upsert({
          where: {
            userId_provider_date_metric: {
              userId,
              provider: 'STRAVA',
              date,
              metric: metric as never,
            },
          },
          create: {
            userId,
            provider: 'STRAVA',
            date,
            metric: metric as never,
            value,
            source: `strava_activity_${act.id}`,
          },
          update: { value: { increment: value }, source: `strava_activity_${act.id}` },
        });
        synced++;
      }
    }

    await prisma.wearableConnection.update({
      where: { userId_provider: { userId, provider: 'STRAVA' } },
      data: { lastSyncedAt: new Date() },
    });

    return { synced, activitiesProcessed: activities.length };
  }

  async function processWebhookEvent(
    objectType: string,
    aspectType: string,
    objectId: number,
    ownerId: number
  ) {
    if (objectType !== 'activity' || aspectType !== 'create') return;

    // Find user by Strava athlete ID (stored in scopes.athleteId)
    const connections = await prisma.wearableConnection.findMany({
      where: { provider: 'STRAVA', connected: true },
    });

    const conn = connections.find(c => {
      const meta = c.scopes as { athleteId?: number } | null;
      return meta?.athleteId === ownerId;
    });

    if (!conn) return;

    const accessToken = await refreshStravaToken(prisma, conn.userId);
    const res = await fetch(`${STRAVA_API_BASE}/activities/${objectId}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!res.ok) return;

    const act = (await res.json()) as StravaActivity;
    const date = act.start_date.slice(0, 10);
    const userId = conn.userId;

    const points: { metric: string; value: number }[] = [
      { metric: 'WORKOUTS', value: 1 },
      { metric: 'DISTANCE_METERS', value: act.distance },
      { metric: 'ACTIVE_MINUTES', value: Math.round(act.moving_time / 60) },
    ];
    if (act.calories > 0) {
      points.push({ metric: 'CALORIES_BURNED', value: Math.round(act.calories) });
    }

    for (const { metric, value } of points) {
      await prisma.wearableDataPoint.upsert({
        where: {
          userId_provider_date_metric: {
            userId,
            provider: 'STRAVA',
            date,
            metric: metric as never,
          },
        },
        create: {
          userId,
          provider: 'STRAVA',
          date,
          metric: metric as never,
          value,
          source: `strava_activity_${act.id}`,
        },
        update: { value: { increment: value }, source: `strava_activity_${act.id}` },
      });
    }
  }

  async function disconnect(userId: string) {
    const conn = await prisma.wearableConnection.findUnique({
      where: { userId_provider: { userId, provider: 'STRAVA' } },
    });
    if (!conn) throw new StravaError('Strava non connecté.', 'NOT_CONNECTED');

    // Revoke token on Strava (best-effort)
    if (conn.accessToken) {
      const plainToken = decryptOptional(conn.accessToken) ?? conn.accessToken;
      await fetch(`${STRAVA_API_BASE}/oauth/deauthorize`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${plainToken}` },
      }).catch(() => {});
    }

    await prisma.wearableConnection.update({
      where: { userId_provider: { userId, provider: 'STRAVA' } },
      data: { connected: false, accessToken: null, refreshToken: null },
    });
  }

  async function getStatus(userId: string) {
    const conn = await prisma.wearableConnection.findUnique({
      where: { userId_provider: { userId, provider: 'STRAVA' } },
      select: { connected: true, lastSyncedAt: true },
    });
    return {
      connected: conn?.connected ?? false,
      lastSyncedAt: conn?.lastSyncedAt?.toISOString() ?? null,
    };
  }

  function verifyWebhook(token: string, challenge: string) {
    if (token !== stravaVerifyToken()) return null;
    return challenge;
  }

  return {
    getAuthUrl,
    handleCallback,
    syncActivities,
    processWebhookEvent,
    disconnect,
    getStatus,
    verifyWebhook,
  };
}

export type StravaService = ReturnType<typeof createStravaService>;
