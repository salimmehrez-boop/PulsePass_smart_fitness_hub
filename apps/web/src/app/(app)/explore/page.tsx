'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { MapView } from '@/components/maps/MapView';
import {
  getFacilities,
  type Facility,
  type FacilityActivityType,
} from '@pulsepass/api-client';
import '@/lib/api';

const ACTIVITY_LABELS: Record<string, string> = {
  YOGA: 'Yoga',
  PADEL: 'Padel',
  SWIMMING: 'Natation',
  CROSSFIT: 'CrossFit',
  RUNNING: 'Running',
  PILATES: 'Pilates',
  MUSCULATION: 'Musculation',
  BOXING: 'Boxe',
  DANCE: 'Danse',
};

const ALL_ACTIVITIES = Object.keys(ACTIVITY_LABELS) as FacilityActivityType[];

export default function ExplorePage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FacilityActivityType | ''>('');
  const [search, setSearch] = useState('');
  const [showMap, setShowMap] = useState(false);

  useEffect(() => {
    async function fetch() {
      setLoading(true);
      try {
        const data = await getFacilities({
          activity: filter || undefined,
          limit: 50,
        });
        setFacilities(data);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, [filter]);

  const filtered = facilities.filter((f) =>
    search
      ? f.name.toLowerCase().includes(search.toLowerCase())
      : true,
  );

  return (
    <Shell>
      <PageHeader
        title="Explorer"
        subtitle={`${facilities.length} salles disponibles`}
        action={
          <Button
            variant="secondary"
            onClick={() => setShowMap(!showMap)}
          >
            {showMap ? 'Liste' : 'Carte'}
          </Button>
        }
      />

      <div className="flex h-[calc(100vh-8rem)] flex-col">
        <div className="flex flex-wrap gap-3 border-b border-kt-border px-8 py-4">
          <Input
            label=""
            placeholder="Rechercher une salle..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="max-w-xs"
          />
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setFilter('')}
              className={`rounded-full px-4 py-2 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all ${
                filter === ''
                  ? 'bg-kt-primary text-kt-on-primary'
                  : 'border border-kt-border-bright text-kt-on-surface-variant hover:border-kt-primary'
              }`}
            >
              Tout
            </button>
            {ALL_ACTIVITIES.map((a) => (
              <button
                key={a}
                onClick={() => setFilter(filter === a ? '' : a)}
                className={`rounded-full px-4 py-2 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all ${
                  filter === a
                    ? 'bg-kt-primary text-kt-on-primary'
                    : 'border border-kt-border-bright text-kt-on-surface-variant hover:border-kt-primary'
                }`}
              >
                {ACTIVITY_LABELS[a]}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex flex-1 items-center justify-center">
            <p className="font-kt-mono text-sm text-kt-on-surface-variant">
              Chargement...
            </p>
          </div>
        ) : showMap ? (
          <div className="flex-1">
            <MapView
              facilities={filtered}
            />
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-8">
            {filtered.length === 0 ? (
              <Card>
                <p className="text-center font-kt-mono text-sm text-kt-on-surface-variant">
                  Aucune salle trouvee.
                </p>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((facility) => (
                  <Link
                    key={facility.id}
                    href={`/facility/${facility.id}`}
                    className="group block"
                  >
                    <Card className="transition-all hover:border-kt-primary/30 h-full">
                      <div className="mb-3 flex items-start justify-between">
                        <h3 className="font-kt-display text-lg font-bold text-white group-hover:text-kt-primary transition-colors">
                          {facility.name}
                        </h3>
                        {facility.rating > 0 && (
                          <span className="rounded-lg bg-kt-warning/15 px-2 py-1 font-kt-mono text-xs font-semibold text-kt-warning">
                            {facility.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                      <p className="font-kt-body text-sm text-kt-on-surface-variant line-clamp-2">
                        {facility.description ?? 'Aucune description'}
                      </p>
                      <p className="mt-2 font-kt-mono text-xs text-kt-on-surface-variant">
                        {facility.address}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {facility.activities.slice(0, 4).map((a) => (
                          <span
                            key={a}
                            className="rounded-full bg-kt-primary/10 px-2.5 py-1 font-kt-mono text-xs text-kt-primary"
                          >
                            {ACTIVITY_LABELS[a] ?? a}
                          </span>
                        ))}
                      </div>
                      {facility.distanceKm != null && (
                        <p className="mt-3 font-kt-mono text-xs text-kt-tertiary">
                          {facility.distanceKm.toFixed(1)} km
                        </p>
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
