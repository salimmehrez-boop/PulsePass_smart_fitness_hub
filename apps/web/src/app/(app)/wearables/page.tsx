'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getWearables, connectWearable, disconnectWearable, getWearableStats, getHealthScore,
  type WearableConnection, type WearableProvider, type WearableStats,
} from '@pulsepass/api-client';
import '@/lib/api';
import {
  Heart, Footprints, Flame, Dumbbell, Route,
  Watch, Link2, Link2Off, Activity, Timer,
} from 'lucide-react';

const PROVIDER_META: Record<WearableProvider, { name: string; icon: React.ElementType; color: string }> = {
  APPLE_HEALTH:          { name: 'Apple Health', icon: Heart, color: 'text-red-400' },
  GOOGLE_HEALTH_CONNECT: { name: 'Google Health', icon: Activity, color: 'text-kt-success' },
  GARMIN:                { name: 'Garmin', icon: Watch, color: 'text-kt-data-blue' },
  FITBIT:                { name: 'Fitbit', icon: Timer, color: 'text-kt-tertiary' },
  STRAVA:                { name: 'Strava', icon: Route, color: 'text-orange-400' },
};

const METRIC_META: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  STEPS:          { label: 'Pas', icon: Footprints, color: 'text-kt-primary' },
  ACTIVE_MINUTES: { label: 'Min actives', icon: Timer, color: 'text-kt-success' },
  CALORIES_BURNED:{ label: 'Calories', icon: Flame, color: 'text-kt-error' },
  WORKOUTS:       { label: 'Entraînements', icon: Dumbbell, color: 'text-kt-warning' },
  DISTANCE_METERS:{ label: 'Distance', icon: Route, color: 'text-kt-tertiary' },
};

const providers: WearableProvider[] = ['APPLE_HEALTH', 'GOOGLE_HEALTH_CONNECT', 'GARMIN', 'FITBIT', 'STRAVA'];

function formatValue(metric: string, value: number) {
  if (metric === 'DISTANCE_METERS') return `${(value / 1000).toFixed(1)} km`;
  return value.toLocaleString('fr-FR');
}

export default function WearablesPage() {
  const [connections, setConnections] = useState<WearableConnection[]>([]);
  const [stats, setStats] = useState<WearableStats[]>([]);
  const [healthScore, setHealthScore] = useState<{ score: number; maxScore: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionProvider, setActionProvider] = useState<WearableProvider | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const [conn, st, hs] = await Promise.all([
          getWearables().catch(() => []),
          getWearableStats().catch(() => []),
          getHealthScore().catch(() => null),
        ]);
        setConnections(conn);
        setStats(st);
        setHealthScore(hs);
      } finally { setLoading(false); }
    }
    load();
  }, []);

  async function handleConnect(provider: WearableProvider) {
    setActionProvider(provider);
    try {
      const c = await connectWearable(provider);
      setConnections(prev => [...prev.filter(x => x.provider !== provider), c]);
    } catch {}
    finally { setActionProvider(null); }
  }

  async function handleDisconnect(provider: WearableProvider) {
    setActionProvider(provider);
    try {
      await disconnectWearable(provider);
      setConnections(prev => prev.filter(x => x.provider !== provider));
    } catch {}
    finally { setActionProvider(null); }
  }

  const latestStats = stats[stats.length - 1];
  const connectedCount = connections.filter((c) => c.connected).length;
  const scorePercent = healthScore ? Math.round((healthScore.score / healthScore.maxScore) * 100) : 0;
  const circumference = 2 * Math.PI * 42;

  return (
    <Shell>
      <PageHeader
        title="Objets connectés"
        subtitle={`${connectedCount} appareil${connectedCount > 1 ? 's' : ''} connecté${connectedCount > 1 ? 's' : ''}`}
      />

      <div className="grid gap-8 p-8 lg:grid-cols-3">
        {/* Left: health score + today stats */}
        <div className="lg:col-span-2 space-y-6">
          {loading ? (
            <PageSkeleton cards={2} rows={0} />
          ) : (
            <>
              {/* Health score */}
              {healthScore && (
                <Card className="relative overflow-hidden">
                  <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-kt-primary/8 blur-3xl" aria-hidden="true" />
                  <h3 className="mb-4 font-kt-display text-lg font-bold text-white">Score de forme</h3>
                  <div className="flex items-center gap-6">
                    {/* Ring */}
                    <div className="relative h-28 w-28 shrink-0">
                      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                        <circle cx="50" cy="50" r="42" fill="none" stroke="#1b2b3f" strokeWidth="8" />
                        <circle
                          cx="50" cy="50" r="42" fill="none"
                          stroke="#c3f400" strokeWidth="8"
                          strokeDasharray={`${(healthScore.score / healthScore.maxScore) * circumference} ${circumference}`}
                          strokeLinecap="round"
                          className="transition-all duration-700"
                        />
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-kt-display text-3xl font-extrabold text-kt-primary tabular-nums leading-none">
                          {healthScore.score}
                        </span>
                        <span className="font-kt-mono text-[10px] text-kt-on-surface-variant">/ {healthScore.maxScore}</span>
                      </div>
                    </div>

                    <div className="flex-1">
                      <p className="font-kt-display text-xl font-bold text-white">
                        {scorePercent >= 80 ? 'Excellent' : scorePercent >= 60 ? 'Bien' : scorePercent >= 40 ? 'Moyen' : 'À améliorer'}
                      </p>
                      <p className="mt-1 font-kt-mono text-sm text-kt-on-surface-variant">
                        {scorePercent}% de votre objectif quotidien
                      </p>
                      {/* Mini progress */}
                      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-kt-surface-highest">
                        <div
                          className={`h-full rounded-full shadow-[0_0_8px_rgba(195,244,0,0.4)] transition-all duration-700 ${
                            scorePercent >= 80 ? 'bg-kt-success' : 'bg-kt-primary'
                          }`}
                          style={{ width: `${scorePercent}%` }}
                          role="progressbar"
                          aria-valuenow={healthScore.score}
                          aria-valuemax={healthScore.maxScore}
                        />
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              {/* Today metrics */}
              {latestStats && latestStats.metrics.length > 0 && (
                <div>
                  <h3 className="mb-4 font-kt-display text-base font-bold text-white">Aujourd&apos;hui</h3>
                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {latestStats.metrics.map((m) => {
                      const meta = METRIC_META[m.metric] ?? { label: m.metric, icon: Activity, color: 'text-kt-primary' };
                      const MetricIcon = meta.icon;
                      return (
                        <div
                          key={m.metric}
                          className="rounded-2xl border border-kt-border bg-kt-surface-mid p-4 transition-colors hover:border-kt-primary/20"
                        >
                          <div className="flex items-center justify-between mb-2">
                            <MetricIcon size={15} className={meta.color} aria-hidden="true" />
                            <span className="font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant">
                              {meta.label}
                            </span>
                          </div>
                          <p className={`font-kt-display text-2xl font-extrabold tabular-nums ${meta.color}`}>
                            {formatValue(m.metric, m.value)}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: devices */}
        <div>
          <h3 className="mb-4 font-kt-display text-base font-bold text-white">Appareils</h3>
          <Card padding="sm">
            <div className="divide-y divide-kt-border">
              {providers.map((p) => {
                const conn = connections.find((c) => c.provider === p);
                const meta = PROVIDER_META[p];
                const ProviderIcon = meta.icon;
                const isConnected = conn?.connected ?? false;
                const isActing = actionProvider === p;

                return (
                  <div key={p} className="flex items-center gap-3 px-2 py-3">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${isConnected ? 'bg-kt-surface-high' : 'bg-kt-surface-highest'}`}>
                      <ProviderIcon size={17} className={isConnected ? meta.color : 'text-kt-on-surface-variant'} aria-hidden="true" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="font-kt-body text-sm font-semibold text-white truncate">{meta.name}</p>
                      {conn?.lastSyncAt ? (
                        <p className="font-kt-mono text-[10px] text-kt-on-surface-variant">
                          Sync {new Date(conn.lastSyncAt).toLocaleDateString('fr-FR')}
                        </p>
                      ) : (
                        <p className="font-kt-mono text-[10px] text-kt-on-surface-variant">Non connecté</p>
                      )}
                    </div>

                    {isConnected ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        leftIcon={<Link2Off size={12} />}
                        onClick={() => handleDisconnect(p)}
                        disabled={isActing}
                      >
                        {isActing ? '...' : 'Retirer'}
                      </Button>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        leftIcon={<Link2 size={12} />}
                        onClick={() => handleConnect(p)}
                        disabled={isActing}
                      >
                        {isActing ? '...' : 'Connecter'}
                      </Button>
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
