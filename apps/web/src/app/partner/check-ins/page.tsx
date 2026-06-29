'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getPartnerCheckIns, type PartnerCheckIn } from '@pulsepass/api-client';

export default function PartnerCheckInsPage() {
  const [checkIns, setCheckIns] = useState<PartnerCheckIn[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try { setCheckIns(await getPartnerCheckIns()); } catch {}
      finally { setLoading(false); }
    }
    fetch();
  }, []);

  return (
    <>
      <PageHeader title="Check-ins" subtitle={`${checkIns.length} entrees`} />
      <div className="p-8">
        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card>
        : checkIns.length === 0 ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun check-in.</p></Card>
        : <div className="space-y-3">
          {checkIns.map((c) => (
            <Card key={c.id} padding="sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-kt-display text-sm font-bold text-white">{c.user.firstName ?? ''} {c.user.lastName ?? ''}</span>
                    <Badge variant="success">Check-in</Badge>
                  </div>
                  <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">{c.user.email}</p>
                  <p className="font-kt-mono text-xs text-kt-primary">{c.activityType} &bull; {c.facility.name}</p>
                </div>
                <div className="text-right">
                  <p className="font-kt-mono text-xs text-kt-success">{c.creditsDeducted} CR</p>
                  <p className="font-kt-mono text-xs text-kt-on-surface-variant">{new Date(c.checkedInAt).toLocaleString('fr-FR')}</p>
                </div>
              </div>
            </Card>
          ))}
        </div>}
      </div>
    </>
  );
}
