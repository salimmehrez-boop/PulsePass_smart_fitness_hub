'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  getBuddySessions,
  getBuddyConnections,
  type BuddySession,
  type BuddyConnection,
} from '@pulsepass/api-client';
import '@/lib/api';

export default function CommunityPage() {
  const [sessions, setSessions] = useState<BuddySession[]>([]);
  const [connections, setConnections] = useState<BuddyConnection[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getBuddySessions().then(setSessions).catch(() => {}),
      getBuddyConnections().then(setConnections).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  return (
    <Shell>
      <PageHeader title="Communaute" />

      <div className="grid gap-8 p-8 lg:grid-cols-2">
        <div>
          <h3 className="mb-4 font-kt-display text-lg font-bold text-white">
            Sessions publiques
          </h3>
          {loading ? (
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant">Chargement...</p></Card>
          ) : sessions.length === 0 ? (
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant">Aucune session publique.</p></Card>
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => (
                <Card key={s.id} padding="sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-kt-display text-sm font-bold text-white">
                        {s.user.firstName ?? 'Utilisateur'}
                      </p>
                      <p className="font-kt-mono text-xs text-kt-primary">{s.slot.activityType}</p>
                      <p className="font-kt-mono text-xs text-kt-on-surface-variant">{s.slot.facility.name}</p>
                    </div>
                    <Button variant="secondary">Rejoindre</Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        <div>
          <h3 className="mb-4 font-kt-display text-lg font-bold text-white">
            Connexions ({connections.length})
          </h3>
          {connections.length === 0 ? (
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant">Aucune connexion.</p></Card>
          ) : (
            <div className="space-y-3">
              {connections.map((c) => (
                <Card key={c.id} padding="sm">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-kt-primary/20">
                      <span className="font-kt-mono text-sm font-bold text-kt-primary">
                        {c.user.firstName?.[0] ?? '?'}
                      </span>
                    </div>
                    <div>
                      <p className="font-kt-body text-sm font-semibold text-white">
                        {c.user.firstName ?? ''} {c.user.lastName ?? ''}
                      </p>
                      <p className="font-kt-mono text-xs text-kt-on-surface-variant">{c.status}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </Shell>
  );
}
