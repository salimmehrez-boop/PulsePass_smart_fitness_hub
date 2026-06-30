'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getStravaStatus, connectStrava, disconnectStrava, syncStrava,
  type StravaStatus,
} from '@pulsepass/api-client';
import '@/lib/api';
import { Activity, RefreshCw, Link2Off, ExternalLink, CheckCircle2, Clock } from 'lucide-react';

export default function StravaPage() {
  const [status, setStatus] = useState<StravaStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try { setStatus(await getStravaStatus()); } catch {}
      finally { setLoading(false); }
    }
    load();
  }, []);

  async function handleConnect() {
    try {
      const { authUrl } = await connectStrava();
      window.open(authUrl, '_blank');
    } catch {}
  }

  async function handleDisconnect() {
    setDisconnecting(true);
    try { await disconnectStrava(); setStatus(await getStravaStatus()); }
    catch {}
    finally { setDisconnecting(false); }
  }

  async function handleSync() {
    setSyncing(true);
    try { await syncStrava(); setStatus(await getStravaStatus()); }
    catch {}
    finally { setSyncing(false); }
  }

  return (
    <Shell>
      <PageHeader
        title="Strava"
        subtitle="Synchronisation des activités"
      />

      <div className="p-8 max-w-2xl">
        {loading ? (
          <PageSkeleton cards={1} rows={2} />
        ) : (
          <Card className="relative overflow-hidden">
            {/* Strava orange glow when connected */}
            {status?.connected && (
              <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-orange-500/10 blur-3xl" aria-hidden="true" />
            )}

            {/* Header */}
            <div className="flex items-center gap-4 mb-6">
              <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${status?.connected ? 'bg-orange-500/15' : 'bg-kt-surface-highest'}`}>
                <Activity size={26} className={status?.connected ? 'text-orange-400' : 'text-kt-on-surface-variant'} aria-hidden="true" />
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h3 className="font-kt-display text-xl font-bold text-white">Strava</h3>
                  {status?.connected && <Badge variant="success">Connecté</Badge>}
                </div>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                  Running, cyclisme & natation
                </p>
              </div>
            </div>

            {status?.connected ? (
              <div className="space-y-5">
                {/* Athlete info */}
                {status.athleteName && (
                  <div className="rounded-xl border border-kt-border bg-kt-surface px-4 py-3">
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">Athlète connecté</p>
                    <p className="mt-1 font-kt-display text-base font-bold text-white">
                      {status.athleteName}
                    </p>
                  </div>
                )}

                {/* Last sync */}
                {status.lastSyncAt && (
                  <div className="flex items-center gap-2 text-kt-on-surface-variant">
                    <Clock size={13} aria-hidden="true" />
                    <span className="font-kt-mono text-xs">
                      Dernière sync : {new Date(status.lastSyncAt).toLocaleString('fr-FR')}
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <Button
                    leftIcon={syncing
                      ? <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                      : <RefreshCw size={14} />
                    }
                    onClick={handleSync}
                    disabled={syncing}
                  >
                    {syncing ? 'Synchronisation...' : 'Sync maintenant'}
                  </Button>
                  <Button
                    variant="ghost"
                    leftIcon={<Link2Off size={14} />}
                    onClick={handleDisconnect}
                    disabled={disconnecting}
                  >
                    {disconnecting ? '...' : 'Déconnecter'}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="space-y-2">
                  {[
                    'Synchronise automatiquement tes courses, sorties vélo et séances de natation',
                    'Gagne des crédits bonus selon tes performances',
                    'Partage tes activités avec ta communauté',
                  ].map((feat) => (
                    <div key={feat} className="flex items-center gap-2">
                      <CheckCircle2 size={14} className="shrink-0 text-kt-success" aria-hidden="true" />
                      <p className="font-kt-body text-sm text-kt-on-surface-variant">{feat}</p>
                    </div>
                  ))}
                </div>

                <Button
                  leftIcon={<ExternalLink size={14} />}
                  onClick={handleConnect}
                >
                  Se connecter avec Strava
                </Button>
              </div>
            )}
          </Card>
        )}
      </div>
    </Shell>
  );
}
