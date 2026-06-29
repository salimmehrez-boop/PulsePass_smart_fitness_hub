'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  getWearables, connectWearable, disconnectWearable, getWearableStats, getHealthScore,
  type WearableConnection, type WearableProvider, type WearableStats,
} from '@pulsepass/api-client';
import '@/lib/api';

const PROVIDER_LABELS: Record<WearableProvider, { name: string; icon: string }> = {
  APPLE_HEALTH: { name: 'Apple Health', icon: '🍎' },
  GOOGLE_HEALTH_CONNECT: { name: 'Google Health Connect', icon: '🤖' },
  GARMIN: { name: 'Garmin', icon: '⌚' },
  FITBIT: { name: 'Fitbit', icon: '💪' },
  STRAVA: { name: 'Strava', icon: '🚴' },
};

const METRIC_LABELS: Record<string, string> = {
  STEPS: 'Pas', ACTIVE_MINUTES: 'Minutes actives', CALORIES_BURNED: 'Calories',
  WORKOUTS: 'Entrainements', DISTANCE_METERS: 'Distance',
};

export default function WearablesPage() {
  const [connections, setConnections] = useState<WearableConnection[]>([]);
  const [stats, setStats] = useState<WearableStats[]>([]);
  const [healthScore, setHealthScore] = useState<{ score: number; maxScore: number } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try {
        const [conn, st, hs] = await Promise.all([
          getWearables().catch(() => []),
          getWearableStats().catch(() => []),
          getHealthScore().catch(() => null),
        ]);
        setConnections(conn);
        setStats(st);
        setHealthScore(hs);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  async function handleConnect(provider: WearableProvider) {
    try {
      const c = await connectWearable(provider);
      setConnections(prev => [...prev.filter(x => x.provider !== provider), c]);
    } catch {}
  }

  async function handleDisconnect(provider: WearableProvider) {
    try {
      await disconnectWearable(provider);
      setConnections(prev => prev.filter(x => x.provider !== provider));
    } catch {}
  }

  const providers: WearableProvider[] = ['APPLE_HEALTH', 'GOOGLE_HEALTH_CONNECT', 'GARMIN', 'FITBIT', 'STRAVA'];
  const latestStats = stats[stats.length - 1];

  return (
    <Shell>
      <PageHeader title="Objets connectes" />

      <div className="grid gap-8 p-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card> : <>
            {healthScore && (
              <Card>
                <h3 className="font-kt-display text-lg font-bold text-white">Score de forme</h3>
                <div className="mt-3 flex items-center gap-4">
                  <div className="relative h-24 w-24">
                    <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                      <circle cx="50" cy="50" r="42" fill="none" stroke="#1b2b3f" strokeWidth="8" />
                      <circle cx="50" cy="50" r="42" fill="none" stroke="#c3f400" strokeWidth="8"
                        strokeDasharray={`${(healthScore.score / healthScore.maxScore) * 264} 264`} strokeLinecap="round" />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <span className="font-kt-display text-2xl font-extrabold text-kt-primary">{healthScore.score}</span>
                    </div>
                  </div>
                  <div>
                    <p className="font-kt-display text-xl font-bold text-white">Score de forme</p>
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">sur {healthScore.maxScore} points</p>
                  </div>
                </div>
              </Card>
            )}

            {latestStats && (
              <Card>
                <h3 className="font-kt-display text-lg font-bold text-white mb-4">Aujourd&apos;hui</h3>
                <div className="grid gap-4 sm:grid-cols-3">
                  {latestStats.metrics.map((m) => (
                    <div key={m.metric} className="rounded-xl border border-kt-border bg-kt-surface p-4 text-center">
                      <p className="font-kt-display text-2xl font-extrabold text-kt-tertiary">{m.value.toLocaleString('fr-FR')}</p>
                      <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">{METRIC_LABELS[m.metric] ?? m.metric}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </>}
        </div>

        <div>
          <Card>
            <h3 className="font-kt-display text-lg font-bold text-white mb-4">Appareils</h3>
            <div className="space-y-3">
              {providers.map((p) => {
                const conn = connections.find((c) => c.provider === p);
                const info = PROVIDER_LABELS[p];
                return (
                  <div key={p} className="flex items-center justify-between rounded-xl border border-kt-border bg-kt-surface p-4">
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{info.icon}</span>
                      <div>
                        <p className="font-kt-body text-sm font-semibold text-white">{info.name}</p>
                        {conn?.lastSyncAt && (
                          <p className="font-kt-mono text-xs text-kt-on-surface-variant">Sync {new Date(conn.lastSyncAt).toLocaleDateString('fr-FR')}</p>
                        )}
                      </div>
                    </div>
                    {conn?.connected ? (
                      <Button variant="ghost" onClick={() => handleDisconnect(p)}>Deconnecter</Button>
                    ) : (
                      <Button variant="secondary" onClick={() => handleConnect(p)}>Connecter</Button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </Shell>
  );
}
