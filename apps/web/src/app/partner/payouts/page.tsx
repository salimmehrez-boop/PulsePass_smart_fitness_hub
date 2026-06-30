'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getPartnerPayouts, exportPartnerPayoutsCsv, type PartnerPayout } from '@pulsepass/api-client';
import { Banknote, ScanLine, Download, Building2 } from 'lucide-react';

export default function PartnerPayoutsPage() {
  const [payouts, setPayouts] = useState<PartnerPayout[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    getPartnerPayouts().then(setPayouts).catch(() => {}).finally(() => setLoading(false));
  }, []);

  async function handleExport() {
    setExporting(true);
    try {
      const csv = await exportPartnerPayoutsCsv();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `payouts-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
    finally { setExporting(false); }
  }

  const total = payouts.reduce((s, p) => s + p.totalCredits, 0);
  const totalCheckIns = payouts.reduce((s, p) => s + p.checkedInBookings, 0);

  if (loading) return <><PageHeader title="Versements" /><PageSkeleton cards={2} rows={4} /></>;

  return (
    <>
      <PageHeader
        title="Versements"
        subtitle={`${payouts.length} salle${payouts.length > 1 ? 's' : ''}`}
        action={
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Download size={14} />}
            onClick={handleExport}
            disabled={exporting || payouts.length === 0}
          >
            {exporting ? 'Export...' : 'Export CSV'}
          </Button>
        }
      />

      <div className="space-y-8 p-8">
        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2">
          <StatCard label="Credits generes" value={total} sub="total toutes salles" icon={Banknote} color="primary" />
          <StatCard label="Check-ins factures" value={totalCheckIns} sub="membres accueillis" icon={ScanLine} color="tertiary" />
        </div>

        {/* Payout list */}
        {payouts.length === 0 ? (
          <EmptyState icon={Banknote} title="Aucun versement" description="Les versements apparaitront ici une fois les premieres seances validees." />
        ) : (
          <Card padding="sm">
            <div className="divide-y divide-kt-border">
              {payouts.map((p, i) => {
                const sharePercent = total > 0 ? Math.round((p.totalCredits / total) * 100) : 0;
                return (
                  <div key={p.facilityId} className="flex items-center gap-4 px-2 py-4">
                    {/* Rank */}
                    <span className="w-7 shrink-0 text-center font-kt-mono text-xs font-bold text-kt-on-surface-variant">
                      {String(i + 1).padStart(2, '0')}
                    </span>

                    {/* Icon */}
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-kt-primary/10 text-kt-primary">
                      <Building2 size={18} aria-hidden="true" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="font-kt-display text-sm font-bold text-white truncate">{p.facilityName}</p>
                      <p className="font-kt-mono text-xs text-kt-on-surface-variant">{p.checkedInBookings} check-in{p.checkedInBookings > 1 ? 's' : ''}</p>
                      {/* Share bar */}
                      <div className="mt-1.5 h-1 w-full max-w-[120px] rounded-full bg-kt-surface-highest overflow-hidden">
                        <div
                          className="h-full rounded-full bg-kt-primary"
                          style={{ width: `${sharePercent}%` }}
                          aria-label={`${sharePercent}% du total`}
                        />
                      </div>
                    </div>

                    {/* Amount */}
                    <div className="text-right shrink-0">
                      <p className="font-kt-display text-xl font-extrabold text-kt-primary tabular-nums">{p.totalCredits}</p>
                      <p className="font-kt-mono text-[10px] text-kt-on-surface-variant uppercase tracking-wider">Credits</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}
      </div>
    </>
  );
}
