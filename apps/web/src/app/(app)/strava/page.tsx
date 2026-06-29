'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  getStravaStatus, connectStrava, disconnectStrava, syncStrava,
  type StravaStatus,
} from '@pulsepass/api-client';
import '@/lib/api';

export default function StravaPage() {
  const [status, setStatus] = useState<StravaStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      setLoading(true);
      try { setStatus(await getStravaStatus()); } catch {}
      finally { setLoading(false); }
    }
    fetch();
  }, []);

  async function handleConnect() {
    try {
      const { authUrl } = await connectStrava();
      window.open(authUrl, '_blank');
    } catch {}
  }

  async function handleDisconnect() {
    try { await disconnectStrava(); setStatus(await getStravaStatus()); } catch {}
  }

  async function handleSync() {
    try { await syncStrava(); setStatus(await getStravaStatus()); } catch {}
  }

  return (
    <Shell>
      <PageHeader title="Strava" />

      <div className="p-8 max-w-2xl">
        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card>
        : <Card>
          <div className="flex items-center gap-4 mb-6">
            <span className="text-4xl">🚴</span>
            <div>
              <h3 className="font-kt-display text-lg font-bold text-white">Strava</h3>
              <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                Synchronise tes activites running, cyclisme et natation
              </p>
            </div>
          </div>

          {status?.connected ? (
            <div className="space-y-4">
              <Badge variant="success">Connecte</Badge>
              {status.athleteName && (
                <p className="font-kt-body text-sm text-kt-on-surface">Athlete: <strong className="text-white">{status.athleteName}</strong></p>
              )}
              {status.lastSyncAt && (
                <p className="font-kt-mono text-xs text-kt-on-surface-variant">Derniere sync: {new Date(status.lastSyncAt).toLocaleString('fr-FR')}</p>
              )}
              <div className="flex gap-3">
                <Button variant="secondary" onClick={handleSync}>Sync maintenant</Button>
                <Button variant="ghost" onClick={handleDisconnect}>Deconnecter</Button>
              </div>
            </div>
          ) : (
            <div>
              <p className="font-kt-body text-sm text-kt-on-surface-variant mb-4">Connecte ton compte Strava pour synchroniser automatiquement tes activites avec PulsePass.</p>
              <Button onClick={handleConnect}>Se connecter avec Strava</Button>
            </div>
          )}
        </Card>}
      </div>
    </Shell>
  );
}
