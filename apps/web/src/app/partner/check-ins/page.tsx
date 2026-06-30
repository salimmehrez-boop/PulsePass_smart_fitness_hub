'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getPartnerCheckIns, type PartnerCheckIn } from '@pulsepass/api-client';
import { ScanLine, Coins } from 'lucide-react';

function activityColor(type: string): string {
  const map: Record<string, string> = {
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
  return map[type] ?? 'bg-kt-primary/15 text-kt-primary';
}

export default function PartnerCheckInsPage() {
  const [checkIns, setCheckIns] = useState<PartnerCheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPartnerCheckIns().then(setCheckIns).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <><PageHeader title="Check-ins" /><PageSkeleton cards={0} rows={5} /></>;

  const totalCredits = checkIns.reduce((s, c) => s + c.creditsDeducted, 0);

  return (
    <>
      <PageHeader
        title="Check-ins"
        subtitle={`${checkIns.length} entree${checkIns.length > 1 ? 's' : ''} • ${totalCredits} CR generes`}
      />
      <div className="p-8">
        {checkIns.length === 0 ? (
          <EmptyState icon={ScanLine} title="Aucun check-in" description="Les acces scannés par vos membres apparaitront ici." />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-kt-border">
            {/* Table header */}
            <div className="grid grid-cols-[2fr_1fr_1fr_1fr] gap-4 border-b border-kt-border bg-kt-surface px-6 py-3">
              {['Membre', 'Activite', 'Credits', 'Date'].map((h) => (
                <p key={h} className="font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant">{h}</p>
              ))}
            </div>

            {/* Rows */}
            <div className="divide-y divide-kt-border bg-kt-surface-mid">
              {checkIns.map((c) => {
                const initials = `${c.user.firstName?.[0] ?? ''}${c.user.lastName?.[0] ?? ''}`.toUpperCase() || c.user.email[0].toUpperCase();
                return (
                  <div key={c.id} className="grid grid-cols-[2fr_1fr_1fr_1fr] items-center gap-4 px-6 py-3.5 transition-colors hover:bg-kt-surface-high">
                    {/* Member */}
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-kt-primary/20 font-kt-mono text-sm font-bold text-kt-primary">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <p className="font-kt-body text-sm font-semibold text-white truncate">
                          {[c.user.firstName, c.user.lastName].filter(Boolean).join(' ') || '—'}
                        </p>
                        <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">{c.user.email}</p>
                      </div>
                    </div>

                    {/* Activity */}
                    <span className={`inline-flex items-center rounded-full px-2.5 py-1 font-kt-mono text-[10px] font-bold uppercase tracking-wider w-fit ${activityColor(c.activityType)}`}>
                      {c.activityType}
                    </span>

                    {/* Credits */}
                    <div className="flex items-center gap-1.5">
                      <Coins size={12} className="text-kt-primary shrink-0" aria-hidden="true" />
                      <span className="font-kt-mono text-sm font-bold text-kt-primary tabular-nums">
                        {c.creditsDeducted} CR
                      </span>
                    </div>

                    {/* Date */}
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                      {new Date(c.checkedInAt).toLocaleString('fr-FR', {
                        day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
