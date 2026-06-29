'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { getPartnerDashboard, type PartnerDashboard } from '@pulsepass/api-client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function PartnerDashboardPage() {
  const [data, setData] = useState<PartnerDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try { setData(await getPartnerDashboard()); } catch {}
      finally { setLoading(false); }
    }
    fetch();
  }, []);

  if (loading) {
    return <><PageHeader title="Dashboard" subtitle="Chargement..." /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card></div></>;
  }

  if (!data) {
    return <><PageHeader title="Dashboard" subtitle="Aucune donnee" /><div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucune donnee.</p></Card></div></>;
  }

  const totalRevenue = data.metrics.reduce((s, m) => s + m.revenueCredits, 0);
  const totalCheckIns = data.metrics.reduce((s, m) => s + m.checkedInBookings, 0);
  const totalNoShows = data.metrics.reduce((s, m) => s + m.noShows, 0);
  const avgFill = data.metrics.length ? (data.metrics.reduce((s, m) => s + m.fillRate, 0) / data.metrics.length).toFixed(0) : '—';

  return (
    <>
      <PageHeader title="Dashboard Partenaire" subtitle={`${data.metrics.length} salle${data.metrics.length > 1 ? 's' : ''}`} />
      <div className="space-y-6 p-8">
        <div className="grid gap-4 sm:grid-cols-4">
          <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Revenus</p><p className="mt-2 font-kt-display text-3xl font-extrabold text-kt-primary">{totalRevenue}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">credits</p></Card>
          <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Check-ins</p><p className="mt-2 font-kt-display text-3xl font-extrabold text-kt-tertiary">{totalCheckIns}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">membres</p></Card>
          <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">No-shows</p><p className="mt-2 font-kt-display text-3xl font-extrabold text-kt-error">{totalNoShows}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">absences</p></Card>
          <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Remplissage</p><p className="mt-2 font-kt-display text-3xl font-extrabold text-kt-success">{avgFill}%</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">moyen</p></Card>
        </div>

        <div>
          <h3 className="mb-4 font-kt-display text-lg font-bold text-white">Par salle</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.metrics.map((m) => (
              <Card key={m.facilityId}>
                <h3 className="font-kt-display text-sm font-bold text-white">{m.facilityName}</h3>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div><p className="font-kt-display text-2xl font-extrabold text-kt-primary">{m.revenueCredits}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">Credits</p></div>
                  <div><p className="font-kt-display text-2xl font-extrabold text-kt-tertiary">{m.checkedInBookings}/{m.totalBookings}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">Check-ins</p></div>
                  <div><p className="font-kt-display text-2xl font-extrabold text-kt-success">{m.fillRate.toFixed(0)}%</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">Remplissage</p></div>
                  <div><p className="font-kt-display text-2xl font-extrabold text-kt-error">{m.noShows}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">No-shows</p></div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <Card>
          <h3 className="mb-4 font-kt-display text-lg font-bold text-white">Revenus par salle</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.metrics.map((m) => ({ name: m.facilityName.substring(0, 15), credits: m.revenueCredits, checkIns: m.checkedInBookings }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1b2b3f" />
                <XAxis dataKey="name" tick={{ fill: '#7a9abf', fontSize: 10 }} />
                <YAxis tick={{ fill: '#7a9abf', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '8px', color: '#d3e4fe' }} />
                <Bar dataKey="credits" fill="#c3f400" radius={[4, 4, 0, 0]} />
                <Bar dataKey="checkIns" fill="#a2eeff" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  );
}
