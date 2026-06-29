'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getTournaments, type Tournament } from '@pulsepass/api-client';
import '@/lib/api';

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'default' }> = {
  OPEN: { label: 'Ouvert', variant: 'success' },
  ONGOING: { label: 'En cours', variant: 'info' },
  COMPLETED: { label: 'Termine', variant: 'default' },
  DRAFT: { label: 'Brouillon', variant: 'default' },
  CANCELLED: { label: 'Annule', variant: 'warning' },
};

const SPORT_LABELS: Record<string, string> = {
  PADEL: 'Padel', TENNIS: 'Tennis', BADMINTON: 'Badminton', SQUASH: 'Squash',
  TABLE_TENNIS: 'Ping-pong', FOOTBALL: 'Football', BASKETBALL: 'Basket', VOLLEYBALL: 'Volley',
};

export default function TournamentsPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { setTournaments(await getTournaments({ limit: 30 })); } catch {}
      finally { setLoading(false); }
    })();
  }, []);

  return (
    <Shell>
      <PageHeader
        title="Tournois"
        subtitle={`${tournaments.length} tournoi${tournaments.length > 1 ? 's' : ''}`}
        action={<Link href="/tournaments/create"><Badge variant="info">+ Creer</Badge></Link>}
      />
      <div className="p-8">
        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card>
        : tournaments.length === 0 ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun tournoi.</p></Card>
        : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => {
            const s = STATUS_MAP[t.status] ?? { label: t.status, variant: 'default' as const };
            return (
              <Link key={t.id} href={`/tournaments/${t.id}`} className="group block">
                <Card className="transition-all hover:border-kt-primary/30 h-full">
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={s.variant}>{s.label}</Badge>
                    <span className="font-kt-mono text-xs text-kt-on-surface-variant">{t.format}</span>
                  </div>
                  <h3 className="font-kt-display text-lg font-bold text-white group-hover:text-kt-primary transition-colors">{t.name}</h3>
                  <p className="mt-1 font-kt-mono text-xs text-kt-primary">{SPORT_LABELS[t.sport] ?? t.sport}</p>
                  {t.description && <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant line-clamp-2">{t.description}</p>}
                  <div className="mt-3 pt-3 border-t border-kt-border flex items-center justify-between">
                    <span className="font-kt-mono text-xs text-kt-on-surface-variant">{t.currentParticipants}/{t.maxParticipants} joueurs</span>
                    <span className="font-kt-mono text-xs text-kt-on-surface-variant">Limite {new Date(t.registrationDeadline).toLocaleDateString('fr-FR')}</span>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>}
      </div>
    </Shell>
  );
}
