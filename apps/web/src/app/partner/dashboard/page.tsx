'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getPartnerDashboard, type PartnerDashboard } from '@pulsepass/api-client';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Coins, ScanLine, AlertCircle, TrendingUp, Building2 } from 'lucide-react';

export default function PartnerDashboardPage() {
  const [data, setData] = useState<PartnerDashboard | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPartnerDashboard().then(setData).catch(() => {}).finally(() => setLoading(false));
  }, []);

  if (loading) return <><PageHeader title="Dashboard Partenaire" /><PageSkeleton cards={4} rows={3} /></>;

  if (!data) return (
    <>
      <PageHeader title="Dashboard Partenaire" subtitle="Aucune donnee" />
      <div className="p-8">
        <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucune donnee disponible.</p></Card>
      </div>
    </>
  );

  const totalRevenue = data.metrics.reduce((s, m) => s + m.revenueCredits, 0);
  const totalCheckIns = data.metrics.reduce((s, m) => s + m.checkedInBookings, 0);
  const totalNoShows = data.metrics.reduce((s, m) => s + m.noShows, 0);
  const avgFill = data.metrics.length
    ? Math.round(data.metrics.reduce((s, m) => s + m.fillRate, 0) / data.metrics.length)
    : 0;

  const chartData = data.metrics.map((m) => ({
    name: m.facilityName.length > 14 ? m.facilityName.slice(0, 14) + '…' : m.facilityName,
    Credits: m.revenueCredits,
    'Check-ins': m.checkedInBookings,
  }));

  return (
    <>
      <PageHeader
        title="Dashboard Partenaire"
        subtitle={`${data.metrics.length} salle${data.metrics.length > 1 ? 's' : ''} geree${data.metrics.length > 1 ? 's' : ''}`}
      />
      <div className="space-y-8 p-8">
        {/* KPI row */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Credits generes" value={totalRevenue} sub="ce mois" icon={Coins} color="primary" />
          <StatCard label="Check-ins" value={totalCheckIns} sub="membres accueillis" icon={ScanLine} color="tertiary" />
          <StatCard label="No-shows" value={totalNoShows} sub="absences" icon={AlertCircle} color="error" />
          <StatCard label="Remplissage moy." value={`${avgFill}%`} sub="taux de fill" icon={TrendingUp} color="success" />
        </div>

        {/* Per facility cards */}
        <div>
          <div className="mb-4 flex items-center gap-3">
            <Building2 size={16} className="text-kt-on-surface-variant" aria-hidden="true" />
            <h2 className="font-kt-display text-lg font-bold text-white">Par salle</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.metrics.map((m) => {
              const fillPct = Math.min(100, Math.round(m.fillRate));
              return (
                <Card key={m.facilityId} className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-kt-display text-sm font-bold text-white leading-tight">{m.facilityName}</h3>
                    <span className="shrink-0 rounded-full bg-kt-primary/15 px-2.5 py-1 font-kt-mono text-xs font-bold text-kt-primary">
                      {fillPct}%
                    </span>
                  </div>

                  {/* Fill rate bar */}
                  <div>
                    <div className="mb-1 flex justify-between">
                      <span className="font-kt-mono text-[10px] text-kt-on-surface-variant uppercase tracking-wider">Remplissage</span>
                      <span className="font-kt-mono text-[10px] text-kt-on-surface-variant">{fillPct}%</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-kt-surface-highest overflow-hidden">
                      <div
                        className="h-full rounded-full bg-kt-primary transition-all duration-500"
                        style={{ width: `${fillPct}%` }}
                        role="progressbar"
                        aria-valuenow={fillPct}
                        aria-valuemin={0}
                        aria-valuemax={100}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { v: m.revenueCredits, l: 'Credits', color: 'text-kt-primary' },
                      { v: `${m.checkedInBookings}/${m.totalBookings}`, l: 'Check-ins', color: 'text-kt-tertiary' },
                      { v: `${m.fillRate.toFixed(0)}%`, l: 'Fill', color: 'text-kt-success' },
                      { v: m.noShows, l: 'No-shows', color: 'text-kt-error' },
                    ].map(({ v, l, color }) => (
                      <div key={l} className="rounded-xl bg-kt-surface-high px-3 py-2.5">
                        <p className={`font-kt-display text-xl font-extrabold tabular-nums ${color}`}>{v}</p>
                        <p className="font-kt-mono text-[10px] uppercase tracking-wider text-kt-on-surface-variant">{l}</p>
                      </div>
                    ))}
                  </div>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Chart */}
        <Card>
          <h3 className="mb-6 font-kt-display text-lg font-bold text-white">Credits & check-ins par salle</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1b2b3f" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#7a9abf', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#7a9abf', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '12px', color: '#d3e4fe', fontSize: 12 }}
                  cursor={{ fill: 'rgba(195,244,0,0.04)' }}
                />
                <Legend wrapperStyle={{ fontSize: 11, color: '#7a9abf', paddingTop: 16 }} />
                <Bar dataKey="Credits" fill="#c3f400" radius={[4, 4, 0, 0]} maxBarSize={40} />
                <Bar dataKey="Check-ins" fill="#a2eeff" radius={[4, 4, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </>
  );
}
