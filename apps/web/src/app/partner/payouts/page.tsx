'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getPartnerPayouts, exportPartnerPayoutsCsv, type PartnerPayout } from '@pulsepass/api-client';

export default function PartnerPayoutsPage() {
  const [payouts, setPayouts] = useState<PartnerPayout[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try { setPayouts(await getPartnerPayouts()); } catch {}
      finally { setLoading(false); }
    }
    fetch();
  }, []);

  async function handleExport() {
    try {
      const csv = await exportPartnerPayoutsCsv();
      const blob = new Blob([csv], { type: 'text/csv' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'payouts.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {}
  }

  const total = payouts.reduce((s, p) => s + p.totalCredits, 0);
  const totalCheckIns = payouts.reduce((s, p) => s + p.checkedInBookings, 0);

  return (
    <>
      <PageHeader title="Versements" subtitle={`${payouts.length} salle${payouts.length > 1 ? 's' : ''}`}
        action={<Button variant="secondary" onClick={handleExport}>Export CSV</Button>} />
      <div className="space-y-6 p-8">
        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card> : <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Total versements</p><p className="mt-2 font-kt-display text-4xl font-extrabold text-kt-primary">{total}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">credits</p></Card>
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Check-ins factures</p><p className="mt-2 font-kt-display text-4xl font-extrabold text-kt-tertiary">{totalCheckIns}</p></Card>
          </div>
          {payouts.length === 0 ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun versement.</p></Card>
          : <div className="space-y-3">
            {payouts.map((p) => (
              <Card key={p.facilityId} padding="sm">
                <div className="flex items-center justify-between">
                  <div><p className="font-kt-display text-sm font-bold text-white">{p.facilityName}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">{p.checkedInBookings} check-ins</p></div>
                  <p className="font-kt-display text-2xl font-extrabold text-kt-primary">{p.totalCredits} CR</p>
                </div>
              </Card>
            ))}
          </div>}
        </>}
      </div>
    </>
  );
}
