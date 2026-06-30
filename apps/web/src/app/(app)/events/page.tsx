'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getEvents, type EventItem, type EventCategory } from '@pulsepass/api-client';
import '@/lib/api';
import { CalendarDays, MapPin, Users, Ticket, Trophy, Smile } from 'lucide-react';

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'error' | 'default' }> = {
  PUBLISHED: { label: 'Ouvert', variant: 'success' },
  FULL:      { label: 'Complet', variant: 'warning' },
  ONGOING:   { label: 'En cours', variant: 'info' },
  COMPLETED: { label: 'Terminé', variant: 'default' },
  CANCELLED: { label: 'Annulé', variant: 'error' },
  DRAFT:     { label: 'Brouillon', variant: 'default' },
};

const LEVEL_MAP: Record<string, string> = {
  BEGINNER: 'Débutant', INTERMEDIATE: 'Intermédiaire', ADVANCED: 'Avancé', ALL: 'Tous niveaux',
};

const CATEGORIES: { value: EventCategory | ''; label: string; icon: React.ElementType }[] = [
  { value: '', label: 'Tout', icon: CalendarDays },
  { value: 'OFFICIAL_COMPETITION', label: 'Compétition', icon: Trophy },
  { value: 'SOCIAL_LEISURE', label: 'Loisir', icon: Smile },
];

const ACTIVITY_COLORS: Record<string, string> = {
  YOGA: 'text-kt-data-purple', PADEL: 'text-kt-primary', SWIMMING: 'text-kt-tertiary',
  CROSSFIT: 'text-kt-error', RUNNING: 'text-kt-warning', PILATES: 'text-kt-data-blue',
  MUSCULATION: 'text-kt-success', BOXING: 'text-kt-error', DANCE: 'text-kt-data-purple',
  TENNIS: 'text-kt-success', FOOTBALL: 'text-kt-success', BASKETBALL: 'text-kt-warning',
};

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<EventCategory | ''>('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        setEvents(await getEvents({ category: category || undefined, sortBy: 'date', limit: 30 }));
      } finally { setLoading(false); }
    }
    load();
  }, [category]);

  return (
    <Shell>
      <PageHeader
        title="Événements"
        subtitle={`${events.length} événement${events.length > 1 ? 's' : ''}`}
      />

      {/* Category tabs */}
      <div className="flex gap-2 border-b border-kt-border bg-kt-surface-mid/40 px-8 py-4">
        {CATEGORIES.map((c) => {
          const CatIcon = c.icon;
          return (
            <button
              key={c.value}
              onClick={() => setCategory(c.value)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-150 ${
                category === c.value
                  ? 'bg-kt-primary text-kt-on-primary shadow-[0_0_12px_rgba(195,244,0,0.3)]'
                  : 'border border-kt-border text-kt-on-surface-variant hover:border-kt-primary/40 hover:text-kt-on-surface'
              }`}
            >
              <CatIcon size={12} aria-hidden="true" />
              {c.label}
            </button>
          );
        })}
      </div>

      <div className="p-8">
        {loading ? (
          <PageSkeleton cards={6} rows={0} />
        ) : events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Aucun événement"
            description="Il n'y a pas d'événements dans cette catégorie pour le moment."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((e) => {
              const s = STATUS_MAP[e.status] ?? { label: e.status, variant: 'default' as const };
              const activityColor = ACTIVITY_COLORS[e.activityType] ?? 'text-kt-primary';
              const fillPct = e.capacity > 0 ? Math.min((e.currentRegistrations / e.capacity) * 100, 100) : 0;
              return (
                <Link key={e.id} href={`/events/${e.id}`} className="group block">
                  <Card className="h-full transition-all duration-200 group-hover:border-kt-primary/30 group-hover:shadow-[0_0_24px_-4px_rgba(195,244,0,0.08)]">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <Badge variant={s.variant}>{s.label}</Badge>
                      {e.price > 0 && (
                        <div className="flex items-center gap-1 rounded-lg bg-kt-surface-highest px-2 py-1">
                          <Ticket size={10} className="text-kt-warning" aria-hidden="true" />
                          <span className="font-kt-mono text-xs font-bold text-kt-warning">{e.price}€</span>
                        </div>
                      )}
                    </div>

                    <h3 className="font-kt-display text-base font-bold text-white transition-colors group-hover:text-kt-primary line-clamp-2 leading-tight">
                      {e.title}
                    </h3>

                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className={`font-kt-mono text-xs font-bold uppercase ${activityColor}`}>
                        {e.activityType}
                      </span>
                      <span className="font-kt-mono text-xs text-kt-on-surface-variant">
                        {LEVEL_MAP[e.level] ?? e.level}
                      </span>
                    </div>

                    {e.description && (
                      <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant line-clamp-2 leading-relaxed">
                        {e.description}
                      </p>
                    )}

                    <div className="mt-4 space-y-2 border-t border-kt-border pt-3">
                      <div className="flex items-start gap-1.5 text-kt-on-surface-variant">
                        <MapPin size={11} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span className="font-kt-mono text-xs line-clamp-1">{e.address}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-kt-tertiary">
                          <CalendarDays size={11} aria-hidden="true" />
                          <span className="font-kt-mono text-xs font-semibold">
                            {new Date(e.startAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
                          <Users size={11} aria-hidden="true" />
                          <span className="font-kt-mono text-xs">{e.currentRegistrations}/{e.capacity}</span>
                        </div>
                      </div>

                      {/* Fill bar */}
                      <div className="h-1 w-full overflow-hidden rounded-full bg-kt-surface-highest">
                        <div
                          className={`h-full rounded-full ${fillPct >= 100 ? 'bg-kt-error' : fillPct >= 80 ? 'bg-kt-warning' : 'bg-kt-primary'}`}
                          style={{ width: `${fillPct}%` }}
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}
