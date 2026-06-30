'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getFacilities, type Facility } from '@pulsepass/api-client';
import { Building2, MapPin, Star } from 'lucide-react';

const activityColors: Record<string, string> = {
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

function ratingColor(r: number) {
  if (r >= 4.5) return 'text-kt-success';
  if (r >= 4.0) return 'text-kt-primary';
  if (r >= 3.5) return 'text-kt-warning';
  return 'text-kt-error';
}

export default function AdminFacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getFacilities({ limit: 50 }).then(setFacilities).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <><PageHeader title="Salles" subtitle="Administration" /><PageSkeleton cards={0} rows={5} /></>;

  return (
    <>
      <PageHeader
        title="Salles partenaires"
        subtitle={`${facilities.length} salle${facilities.length > 1 ? 's' : ''} referencee${facilities.length > 1 ? 's' : ''}`}
      />

      <div className="p-8">
        {facilities.length === 0 ? (
          <EmptyState icon={Building2} title="Aucune salle" description="Aucune salle partenaire n'est encore referencee." />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-kt-border">
            {/* Header */}
            <div className="grid grid-cols-[2fr_1fr_auto] gap-4 border-b border-kt-border bg-kt-surface px-6 py-3">
              {['Salle', 'Activites', 'Note'].map((h) => (
                <p key={h} className="font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant last:text-right">{h}</p>
              ))}
            </div>

            <div className="divide-y divide-kt-border bg-kt-surface-mid">
              {facilities.map((f) => (
                <div key={f.id} className="grid grid-cols-[2fr_1fr_auto] items-center gap-4 px-6 py-4 transition-colors hover:bg-kt-surface-high">
                  {/* Facility info */}
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-kt-warning/15 text-kt-warning">
                      <Building2 size={18} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-kt-display text-sm font-bold text-white truncate">{f.name}</p>
                      <div className="mt-0.5 flex items-center gap-1 text-kt-on-surface-variant">
                        <MapPin size={10} aria-hidden="true" />
                        <p className="font-kt-mono text-xs truncate">{f.address}</p>
                      </div>
                    </div>
                  </div>

                  {/* Activities */}
                  <div className="flex flex-wrap gap-1.5">
                    {f.activities.slice(0, 3).map((a) => (
                      <span key={a} className={`rounded-full px-2 py-0.5 font-kt-mono text-[10px] font-bold uppercase tracking-wider ${activityColors[a] ?? 'bg-kt-surface-highest text-kt-on-surface-variant'}`}>
                        {a}
                      </span>
                    ))}
                    {f.activities.length > 3 && (
                      <span className="rounded-full bg-kt-surface-highest px-2 py-0.5 font-kt-mono text-[10px] text-kt-on-surface-variant">
                        +{f.activities.length - 3}
                      </span>
                    )}
                  </div>

                  {/* Rating */}
                  <div className="flex items-center justify-end gap-1.5">
                    <Star size={13} className="text-kt-warning fill-kt-warning" aria-hidden="true" />
                    <span className={`font-kt-display text-base font-extrabold tabular-nums ${ratingColor(f.rating)}`}>
                      {f.rating.toFixed(1)}
                    </span>
                    <span className="font-kt-mono text-xs text-kt-on-surface-variant">
                      ({f.reviewCount})
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
