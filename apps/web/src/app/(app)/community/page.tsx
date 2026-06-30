'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getBuddySessions,
  getBuddyConnections,
  type BuddySession,
  type BuddyConnection,
} from '@pulsepass/api-client';
import '@/lib/api';
import { Users, Radio, UserCheck, MapPin, Clock } from 'lucide-react';

const ACTIVITY_COLORS: Record<string, string> = {
  YOGA: 'bg-kt-data-purple/15 text-kt-data-purple',
  PADEL: 'bg-kt-primary/15 text-kt-primary',
  SWIMMING: 'bg-kt-tertiary/15 text-kt-tertiary',
  CROSSFIT: 'bg-kt-error/15 text-kt-error',
  RUNNING: 'bg-kt-warning/15 text-kt-warning',
  PILATES: 'bg-kt-data-blue/15 text-kt-data-blue',
  MUSCULATION: 'bg-kt-success/15 text-kt-success',
  BOXING: 'bg-kt-error/15 text-kt-error',
  DANCE: 'bg-kt-data-purple/15 text-kt-data-purple',
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
}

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

  const accepted = connections.filter((c) => c.status === 'ACCEPTED');

  return (
    <Shell>
      <PageHeader
        title="Communauté"
        subtitle={`${sessions.length} session${sessions.length > 1 ? 's' : ''} publique${sessions.length > 1 ? 's' : ''} · ${accepted.length} connexion${accepted.length > 1 ? 's' : ''}`}
      />

      <div className="grid gap-8 p-8 lg:grid-cols-2">
        {/* Public sessions */}
        <section>
          <h3 className="mb-4 flex items-center gap-2 font-kt-display text-base font-bold text-white">
            <Radio size={15} className="text-kt-success" aria-hidden="true" />
            Sessions publiques
            {sessions.length > 0 && (
              <span className="rounded-full bg-kt-success/15 px-2 py-0.5 font-kt-mono text-[10px] font-bold text-kt-success">
                {sessions.length}
              </span>
            )}
          </h3>

          {loading ? (
            <PageSkeleton cards={0} rows={3} />
          ) : sessions.length === 0 ? (
            <EmptyState
              icon={Radio}
              title="Aucune session publique"
              description="Les membres qui partagent leurs séances apparaîtront ici."
            />
          ) : (
            <div className="space-y-3">
              {sessions.map((s) => {
                const activityCls = ACTIVITY_COLORS[s.slot.activityType] ?? 'bg-kt-surface-highest text-kt-on-surface-variant';
                const initials = (s.user.firstName?.[0] ?? '?').toUpperCase();
                return (
                  <Card key={s.id} className="transition-all duration-200 hover:border-kt-primary/20">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex gap-3 min-w-0">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kt-primary/20 font-kt-mono text-sm font-bold text-kt-primary">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <p className="font-kt-display text-sm font-bold text-white truncate">
                              {s.user.firstName ?? 'Utilisateur'}
                            </p>
                            <span className={`rounded-full px-2 py-0.5 font-kt-mono text-[10px] font-bold uppercase ${activityCls}`}>
                              {s.slot.activityType}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
                            <MapPin size={11} aria-hidden="true" />
                            <span className="font-kt-mono text-xs truncate">{s.slot.facility.name}</span>
                          </div>
                          <div className="mt-1 flex items-center gap-1.5 text-kt-on-surface-variant">
                            <Clock size={11} aria-hidden="true" />
                            <span className="font-kt-mono text-xs">
                              {formatDate(s.slot.startAt)} · {formatTime(s.slot.startAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <Button variant="secondary" size="sm">Rejoindre</Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Connections */}
        <section>
          <h3 className="mb-4 flex items-center gap-2 font-kt-display text-base font-bold text-white">
            <UserCheck size={15} className="text-kt-primary" aria-hidden="true" />
            Connexions
            <span className="rounded-full bg-kt-primary/15 px-2 py-0.5 font-kt-mono text-[10px] font-bold text-kt-primary">
              {accepted.length}
            </span>
          </h3>

          {loading ? (
            <PageSkeleton cards={0} rows={3} />
          ) : accepted.length === 0 ? (
            <EmptyState
              icon={Users}
              title="Aucune connexion"
              description="Trouvez des buddies dans l'onglet Connexions."
            />
          ) : (
            <div className="space-y-3">
              {accepted.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center gap-3 rounded-2xl border border-kt-border bg-kt-surface-mid p-4 transition-colors hover:border-kt-primary/20 hover:bg-kt-surface-high"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-kt-primary/20 font-kt-mono text-sm font-bold text-kt-primary">
                    {(c.user.firstName?.[0] ?? '?').toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-kt-body text-sm font-semibold text-white truncate">
                      {c.user.firstName ?? ''} {c.user.lastName ?? ''}
                    </p>
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">{c.user.email}</p>
                  </div>
                  <span className="h-2 w-2 shrink-0 rounded-full bg-kt-success" aria-label="Connecté" />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}
