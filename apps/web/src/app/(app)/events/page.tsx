'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getEvents, type EventItem, type EventCategory } from '@pulsepass/api-client';
import '@/lib/api';

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'warning' | 'info' | 'error' | 'default' }> = {
  PUBLISHED: { label: 'Ouvert', variant: 'success' },
  FULL: { label: 'Complet', variant: 'warning' },
  ONGOING: { label: 'En cours', variant: 'info' },
  COMPLETED: { label: 'Termine', variant: 'default' },
  CANCELLED: { label: 'Annule', variant: 'error' },
  DRAFT: { label: 'Brouillon', variant: 'default' },
};

const CATEGORIES: { value: EventCategory | ''; label: string }[] = [
  { value: '', label: 'Tout' },
  { value: 'OFFICIAL_COMPETITION', label: 'Competition' },
  { value: 'SOCIAL_LEISURE', label: 'Loisir' },
];

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<EventCategory | ''>('');

  useEffect(() => {
    async function fetch() {
      setLoading(true);
      try {
        setEvents(await getEvents({ category: category || undefined, sortBy: 'date', limit: 30 }));
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [category]);

  return (
    <Shell>
      <PageHeader title="Evenements" subtitle={`${events.length} evenement${events.length > 1 ? 's' : ''}`} />
      <div className="border-b border-kt-border px-8 py-4 flex gap-3">
        {CATEGORIES.map((c) => (
          <button key={c.value} onClick={() => setCategory(c.value)}
            className={`rounded-full px-4 py-2 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all ${category === c.value ? 'bg-kt-primary text-kt-on-primary' : 'border border-kt-border-bright text-kt-on-surface-variant hover:border-kt-primary'}`}>
            {c.label}
          </button>
        ))}
      </div>
      <div className="p-8">
        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card>
        : events.length === 0 ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun evenement.</p></Card>
        : <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((e) => {
            const s = STATUS_MAP[e.status] ?? { label: e.status, variant: 'default' as const };
            return (
              <Link key={e.id} href={`/events/${e.id}`} className="group block">
                <Card className="transition-all hover:border-kt-primary/30 h-full">
                  <div className="flex items-center justify-between mb-3">
                    <Badge variant={s.variant as 'success' | 'warning' | 'info' | 'error' | 'default'}>{s.label}</Badge>
                    {e.price > 0 && <span className="font-kt-mono text-xs text-kt-primary">{e.price}€</span>}
                  </div>
                  <h3 className="font-kt-display text-lg font-bold text-white group-hover:text-kt-primary transition-colors">{e.title}</h3>
                  <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">{e.activityType} • {e.level}</p>
                  <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant line-clamp-2">{e.description}</p>
                  <div className="mt-3 pt-3 border-t border-kt-border">
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">{e.address}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-kt-mono text-xs text-kt-tertiary">{new Date(e.startAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                      <span className="font-kt-mono text-xs text-kt-on-surface-variant">{e.currentRegistrations}/{e.capacity}</span>
                    </div>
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
