'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { getFacilities, type Facility } from '@pulsepass/api-client';

export default function AdminFacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      setLoading(true);
      try {
        setFacilities(await getFacilities({ limit: 50 }));
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  if (loading) {
    return <><PageHeader title="Salles" subtitle="Chargement..." /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card></div></>;
  }

  return (
    <>
      <PageHeader title="Salles" subtitle={`${facilities.length} referencees`} />
      <div className="p-8">
        <div className="space-y-3">
          {facilities.map((f) => (
            <Card key={f.id} padding="sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-kt-display text-sm font-bold text-white">{f.name}</p>
                  <p className="font-kt-mono text-xs text-kt-on-surface-variant">{f.address}</p>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {f.activities.map((a) => <Badge key={a}>{a}</Badge>)}
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-kt-display text-lg font-bold text-kt-warning">{f.rating.toFixed(1)}</p>
                  <p className="font-kt-mono text-xs text-kt-on-surface-variant">{f.reviewCount} avis</p>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </>
  );
}
