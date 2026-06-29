'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { getPartnerAnalytics, type PartnerAnalytics } from '@pulsepass/api-client';
import { LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const COLORS = ['#c3f400', '#a2eeff', '#bf5af2', '#ffbb00', '#ff5a5a', '#2d7ff9'];

export default function PartnerAnalyticsPage() {
  const [data, setData] = useState<PartnerAnalytics | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      setLoading(true);
      try { setData(await getPartnerAnalytics(days)); } catch {}
      finally { setLoading(false); }
    }
    fetch();
  }, [days]);

  return (
    <>
      <PageHeader title="Analytics" subtitle={data ? `${data.period.days} jours d'analyse` : 'Chargement...'}
        action={
          <select value={days} onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-xl border border-kt-border-bright bg-kt-surface px-4 py-2 font-kt-mono text-xs text-kt-on-surface">
            <option value={7}>7 jours</option>
            <option value={30}>30 jours</option>
            <option value={90}>90 jours</option>
          </select>
        } />
      <div className="space-y-6 p-8">
        {loading ? <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p></Card>
        : data ? <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Evolution check-ins</p>
              <p className={`mt-2 font-kt-display text-3xl font-extrabold ${data.trends.checkInsChange >= 0 ? 'text-kt-success' : 'text-kt-error'}`}>
                {data.trends.checkInsChange >= 0 ? '+' : ''}{data.trends.checkInsChange.toFixed(0)}%</p></Card>
            <Card><p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Evolution revenus</p>
              <p className={`mt-2 font-kt-display text-3xl font-extrabold ${data.trends.revenueChange >= 0 ? 'text-kt-success' : 'text-kt-error'}`}>
                {data.trends.revenueChange >= 0 ? '+' : ''}{data.trends.revenueChange.toFixed(0)}%</p></Card>
          </div>

          <Card><h3 className="mb-4 font-kt-display text-lg font-bold text-white">Check-ins quotidiens</h3><div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.dailyCheckIns.map((d) => ({ ...d, date: new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) }))}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1b2b3f" /><XAxis dataKey="date" tick={{ fill: '#7a9abf', fontSize: 10 }} /><YAxis tick={{ fill: '#7a9abf', fontSize: 10 }} />
                <Tooltip contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '8px', color: '#d3e4fe' }} />
                <Line type="monotone" dataKey="count" stroke="#c3f400" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div></Card>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card><h3 className="mb-4 font-kt-display text-lg font-bold text-white">Par activite</h3><div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={data.activityBreakdown} dataKey="count" nameKey="activityType" cx="50%" cy="50%" outerRadius={100}
                    label={({ name, percent }) => `${name} (${((percent ?? 0) * 100).toFixed(0)}%)`}>
                    {data.activityBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '8px', color: '#d3e4fe' }} />
                </PieChart>
              </ResponsiveContainer>
            </div></Card>

            <Card><h3 className="mb-4 font-kt-display text-lg font-bold text-white">Par salle</h3><div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data.facilities} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="#1b2b3f" /><XAxis type="number" tick={{ fill: '#7a9abf', fontSize: 10 }} /><YAxis dataKey="name" type="category" tick={{ fill: '#7a9abf', fontSize: 10 }} width={100} />
                  <Tooltip contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '8px', color: '#d3e4fe' }} />
                  <Bar dataKey="checkIns" fill="#c3f400" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div></Card>
          </div>
        </> : <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucune donnee.</p></Card>}
      </div>
    </>
  );
}
