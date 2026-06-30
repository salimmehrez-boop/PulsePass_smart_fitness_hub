'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { MapView } from '@/components/maps/MapView';
import {
  getFacilities,
  type Facility,
  type FacilityActivityType,
} from '@pulsepass/api-client';
import '@/lib/api';
import { Search, Map, LayoutList, Star, MapPin, Navigation } from 'lucide-react';

const ACTIVITY_LABELS: Record<string, string> = {
  YOGA: 'Yoga', PADEL: 'Padel', SWIMMING: 'Natation', CROSSFIT: 'CrossFit',
  RUNNING: 'Running', PILATES: 'Pilates', MUSCULATION: 'Muscu',
  BOXING: 'Boxe', DANCE: 'Danse',
};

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

const ALL_ACTIVITIES = Object.keys(ACTIVITY_LABELS) as FacilityActivityType[];

function ratingColor(r: number) {
  if (r >= 4.5) return 'text-kt-success';
  if (r >= 4.0) return 'text-kt-primary';
  if (r >= 3.5) return 'text-kt-warning';
  return 'text-kt-error';
}

export default function ExplorePage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FacilityActivityType | ''>('');
  const [search, setSearch] = useState('');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await getFacilities({ activity: filter || undefined, limit: 50 });
        setFacilities(data);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    }
    load();
  }, [filter]);

  const filtered = facilities.filter((f) =>
    search ? f.name.toLowerCase().includes(search.toLowerCase()) : true,
  );

  return (
    <Shell>
      <PageHeader
        title="Explorer"
        subtitle={`${facilities.length} salle${facilities.length > 1 ? 's' : ''} disponible${facilities.length > 1 ? 's' : ''}`}
        action={
          <button
            onClick={() => setShowMap(!showMap)}
            className="inline-flex items-center gap-2 rounded-xl border border-kt-border bg-kt-surface px-3 py-2 font-kt-mono text-xs font-semibold text-kt-on-surface-variant transition-all duration-150 hover:border-kt-primary/40 hover:text-kt-on-surface"
          >
            {showMap ? <><LayoutList size={13} aria-hidden="true" /> Liste</> : <><Map size={13} aria-hidden="true" /> Carte</>}
          </button>
        }
      />

      <div className="flex h-[calc(100vh-8rem)] flex-col">
        {/* Filters bar */}
        <div className="flex flex-wrap items-center gap-3 border-b border-kt-border bg-kt-surface-mid/40 px-8 py-4">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-kt-on-surface-variant" aria-hidden="true" />
            <input
              type="search"
              placeholder="Rechercher..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-52 rounded-xl border border-kt-border bg-kt-surface pl-8 pr-3 font-kt-body text-sm text-kt-on-surface placeholder:text-kt-on-surface-variant focus:border-kt-primary focus:outline-none focus:ring-1 focus:ring-kt-primary/20"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilter('')}
              className={`rounded-full px-3 py-1.5 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-150 ${
                filter === ''
                  ? 'bg-kt-primary text-kt-on-primary shadow-[0_0_12px_rgba(195,244,0,0.3)]'
                  : 'border border-kt-border text-kt-on-surface-variant hover:border-kt-primary/40 hover:text-kt-on-surface'
              }`}
            >
              Tout
            </button>
            {ALL_ACTIVITIES.map((a) => (
              <button
                key={a}
                onClick={() => setFilter(filter === a ? '' : a)}
                className={`rounded-full px-3 py-1.5 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-150 ${
                  filter === a
                    ? 'bg-kt-primary text-kt-on-primary shadow-[0_0_12px_rgba(195,244,0,0.3)]'
                    : 'border border-kt-border text-kt-on-surface-variant hover:border-kt-primary/40 hover:text-kt-on-surface'
                }`}
              >
                {ACTIVITY_LABELS[a]}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="flex-1 overflow-y-auto p-8">
            <PageSkeleton cards={6} rows={0} />
          </div>
        ) : showMap ? (
          <div className="flex-1">
            <MapView facilities={filtered} />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-8">
            {filtered.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Aucune salle trouvée"
                description="Essayez un autre terme ou modifiez vos filtres d'activité."
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((facility) => (
                  <Link key={facility.id} href={`/facility/${facility.id}`} className="group block">
                    <Card className="h-full transition-all duration-200 group-hover:border-kt-primary/30 group-hover:shadow-[0_0_24px_-4px_rgba(195,244,0,0.08)]">
                      <div className="mb-3 flex items-start justify-between gap-2">
                        <h3 className="font-kt-display text-base font-bold text-white transition-colors group-hover:text-kt-primary line-clamp-1">
                          {facility.name}
                        </h3>
                        {facility.rating > 0 && (
                          <div className={`flex shrink-0 items-center gap-1 rounded-lg bg-kt-surface-highest px-2 py-1 ${ratingColor(facility.rating)}`}>
                            <Star size={10} className="fill-current" aria-hidden="true" />
                            <span className="font-kt-mono text-xs font-bold tabular-nums">
                              {facility.rating.toFixed(1)}
                            </span>
                          </div>
                        )}
                      </div>

                      {facility.description && (
                        <p className="mb-3 font-kt-body text-sm leading-relaxed text-kt-on-surface-variant line-clamp-2">
                          {facility.description}
                        </p>
                      )}

                      <div className="flex items-start gap-1.5 text-kt-on-surface-variant">
                        <MapPin size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <p className="font-kt-mono text-xs line-clamp-1">{facility.address}</p>
                      </div>

                      {facility.activities.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {facility.activities.slice(0, 4).map((a) => (
                            <span
                              key={a}
                              className={`rounded-full px-2.5 py-0.5 font-kt-mono text-[10px] font-bold uppercase tracking-wider ${ACTIVITY_COLORS[a] ?? 'bg-kt-surface-highest text-kt-on-surface-variant'}`}
                            >
                              {ACTIVITY_LABELS[a] ?? a}
                            </span>
                          ))}
                          {facility.activities.length > 4 && (
                            <span className="rounded-full bg-kt-surface-highest px-2.5 py-0.5 font-kt-mono text-[10px] text-kt-on-surface-variant">
                              +{facility.activities.length - 4}
                            </span>
                          )}
                        </div>
                      )}

                      {facility.distanceKm != null && (
                        <div className="mt-3 flex items-center gap-1.5 border-t border-kt-border pt-3">
                          <Navigation size={11} className="text-kt-tertiary" aria-hidden="true" />
                          <span className="font-kt-mono text-xs font-semibold text-kt-tertiary">
                            {facility.distanceKm.toFixed(1)} km
                          </span>
                        </div>
                      )}
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Shell>
  );
}
