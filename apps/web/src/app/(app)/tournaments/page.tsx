'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getTournaments, type Tournament } from '@pulsepass/api-client';
import '@/lib/api';
import { Swords, Users, Calendar, Plus, Trophy } from 'lucide-react';

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'default' | 'error' }> = {
  OPEN:      { label: 'Inscriptions ouvertes', variant: 'success' },
  ONGOING:   { label: 'En cours', variant: 'info' },
  COMPLETED: { label: 'Terminé', variant: 'default' },
  DRAFT:     { label: 'Brouillon', variant: 'default' },
  CANCELLED: { label: 'Annulé', variant: 'error' },
};

const SPORT_LABELS: Record<string, string> = {
  PADEL: 'Padel', TENNIS: 'Tennis', BADMINTON: 'Badminton', SQUASH: 'Squash',
  TABLE_TENNIS: 'Ping-pong', FOOTBALL: 'Football', BASKETBALL: 'Basket', VOLLEYBALL: 'Volley',
};

const SPORT_COLORS: Record<string, string> = {
  PADEL: 'text-kt-primary', TENNIS: 'text-kt-success', BADMINTON: 'text-kt-tertiary',
  SQUASH: 'text-kt-warning', TABLE_TENNIS: 'text-kt-data-blue', FOOTBALL: 'text-kt-success',
  BASKETBALL: 'text-kt-warning', VOLLEYBALL: 'text-kt-data-purple',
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

  const open = tournaments.filter((t) => t.status === 'OPEN');
  const others = tournaments.filter((t) => t.status !== 'OPEN');

  return (
    <Shell>
      <PageHeader
        title="Tournois"
        subtitle={`${tournaments.length} tournoi${tournaments.length > 1 ? 's' : ''}`}
        action={
          <Link href="/tournaments/create">
            <Button size="sm" leftIcon={<Plus size={13} />}>Créer</Button>
          </Link>
        }
      />

      <div className="p-8 space-y-8">
        {loading ? (
          <PageSkeleton cards={6} rows={0} />
        ) : tournaments.length === 0 ? (
          <EmptyState
            icon={Trophy}
            title="Aucun tournoi disponible"
            description="Créez le premier tournoi ou revenez plus tard."
            action={
              <Link href="/tournaments/create">
                <Button leftIcon={<Plus size={14} />}>Créer un tournoi</Button>
              </Link>
            }
          />
        ) : (
          <>
            {open.length > 0 && (
              <section>
                <h2 className="mb-4 font-kt-display text-sm font-bold uppercase tracking-widest text-kt-primary">
                  Inscriptions ouvertes · {open.length}
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {open.map((t) => <TournamentCard key={t.id} tournament={t} />)}
                </div>
              </section>
            )}
            {others.length > 0 && (
              <section>
                <h2 className="mb-4 font-kt-display text-sm font-bold uppercase tracking-widest text-kt-on-surface-variant">
                  Autres
                </h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {others.map((t) => <TournamentCard key={t.id} tournament={t} />)}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}

function TournamentCard({ tournament: t }: { tournament: Tournament }) {
  const s = STATUS_MAP[t.status] ?? { label: t.status, variant: 'default' as const };
  const sportColor = SPORT_COLORS[t.sport] ?? 'text-kt-primary';
  const fillPct = t.maxParticipants > 0 ? Math.min((t.currentParticipants / t.maxParticipants) * 100, 100) : 0;
  const isFull = t.currentParticipants >= t.maxParticipants;

  return (
    <Link href={`/tournaments/${t.id}`} className="group block">
      <Card className="h-full transition-all duration-200 group-hover:border-kt-primary/30 group-hover:shadow-[0_0_24px_-4px_rgba(195,244,0,0.08)]">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Badge variant={s.variant}>{s.label}</Badge>
          <span className="font-kt-mono text-[10px] text-kt-on-surface-variant uppercase tracking-wider">{t.format}</span>
        </div>

        <div className="flex items-start justify-between gap-2">
          <h3 className="font-kt-display text-base font-bold text-white transition-colors group-hover:text-kt-primary line-clamp-2 leading-tight">
            {t.name}
          </h3>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-kt-surface-highest">
            <Swords size={16} className={sportColor} aria-hidden="true" />
          </div>
        </div>

        <p className={`mt-1 font-kt-mono text-xs font-bold uppercase tracking-wider ${sportColor}`}>
          {SPORT_LABELS[t.sport] ?? t.sport}
        </p>

        {t.description && (
          <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant line-clamp-2 leading-relaxed">
            {t.description}
          </p>
        )}

        <div className="mt-4 space-y-2 border-t border-kt-border pt-3">
          {/* Participants */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
              <Users size={11} aria-hidden="true" />
              <span className="font-kt-mono text-xs">
                {t.currentParticipants} / {t.maxParticipants} joueurs
              </span>
            </div>
            {isFull && (
              <span className="font-kt-mono text-[10px] font-bold uppercase tracking-wider text-kt-error">Complet</span>
            )}
          </div>
          {/* Progress bar */}
          <div className="h-1 w-full overflow-hidden rounded-full bg-kt-surface-highest">
            <div
              className={`h-full rounded-full transition-all ${isFull ? 'bg-kt-error' : 'bg-kt-primary'}`}
              style={{ width: `${fillPct}%` }}
              aria-hidden="true"
            />
          </div>

          {/* Deadline */}
          <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
            <Calendar size={11} aria-hidden="true" />
            <span className="font-kt-mono text-xs">
              Limite {new Date(t.registrationDeadline).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}
