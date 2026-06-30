'use client';

import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { StatCard } from '@/components/ui/StatCard';
import { getPartnerAnalytics, type PartnerAnalytics } from '@pulsepass/api-client';
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { TrendingUp, Coins } from 'lucide-react';

const COLORS = ['#c3f400', '#a2eeff', '#bf5af2', '#ffbb00', '#ff5a5a', '#2d7ff9'];

export default function PartnerAnalyticsPage() {
  const [data, setData] = useState<PartnerAnalytics | null>(null);
  const [days, setDays] = useState(30);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    getPartnerAnalytics(days).then(setData).catch(() => {}).finally(() => setLoading(false));
  }, [days]);

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle={data ? `${data.period.days} jours d'analyse` : undefined}
        action={
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="rounded-xl border border-kt-border-bright bg-kt-surface-mid px-4 py-2 font-kt-mono text-xs text-kt-on-surface transition-colors hover:border-kt-primary focus:outline-none focus:ring-2 focus:ring-kt-primary cursor-pointer"
            aria-label="Periode d'analyse"
          >
            <option value={7}>7 jours</option>
            <option value={30}>30 jours</option>
            <option value={90}>90 jours</option>
          </select>
        }
      />

      <div className="space-y-6 p-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 rounded-full border-2 border-kt-primary border-t-transparent animate-spin" aria-hidden="true" />
              <p className="font-kt-mono text-xs text-kt-on-surface-variant">Chargement des analytics...</p>
            </div>
          </div>
        ) : !data ? (
          <Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucune donnee.</p></Card>
        ) : (
          <>
            {/* Trend KPIs */}
            <div className="grid gap-4 sm:grid-cols-2">
              <StatCard
                label="Evolution check-ins"
                value={`${data.trends.checkInsChange >= 0 ? '+' : ''}${data.trends.checkInsChange.toFixed(0)}%`}
                sub={`vs periode precedente`}
                icon={TrendingUp}
                color={data.trends.checkInsChange >= 0 ? 'success' : 'error'}
              />
              <StatCard
                label="Evolution revenus"
                value={`${data.trends.revenueChange >= 0 ? '+' : ''}${data.trends.revenueChange.toFixed(0)}%`}
                sub={`vs periode precedente`}
                icon={Coins}
                color={data.trends.revenueChange >= 0 ? 'success' : 'error'}
              />
            </div>

            {/* Daily check-ins line chart */}
            <Card>
              <h3 className="mb-6 font-kt-display text-lg font-bold text-white">Check-ins quotidiens</h3>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.dailyCheckIns.map((d) => ({
                    ...d,
                    date: new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }),
                  }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1b2b3f" vertical={false} />
                    <XAxis dataKey="date" tick={{ fill: '#7a9abf', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fill: '#7a9abf', fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '12px', color: '#d3e4fe', fontSize: 12 }} cursor={{ stroke: '#c3f400', strokeWidth: 1, strokeDasharray: '4 2' }} />
                    <Line type="monotone" dataKey="count" name="Check-ins" stroke="#c3f400" strokeWidth={2.5} dot={false} activeDot={{ r: 5, fill: '#c3f400', stroke: '#031427', strokeWidth: 2 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>

            {/* Pie + bar */}
            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <h3 className="mb-6 font-kt-display text-lg font-bold text-white">Par activite</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.activityBreakdown}
                        dataKey="count"
                        nameKey="activityType"
                        cx="50%"
                        cy="50%"
                        outerRadius={90}
                        innerRadius={40}
                        paddingAngle={3}
                        label={({ name, percent }) => `${name} ${((percent ?? 0) * 100).toFixed(0)}%`}
                        labelLine={false}
                      >
                        {data.activityBreakdown.map((_, i) => (
                          <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="transparent" />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '12px', color: '#d3e4fe', fontSize: 12 }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card>
                <h3 className="mb-6 font-kt-display text-lg font-bold text-white">Check-ins par salle</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.facilities} layout="vertical" barSize={14}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1b2b3f" horizontal={false} />
                      <XAxis type="number" tick={{ fill: '#7a9abf', fontSize: 11 }} axisLine={false} tickLine={false} />
                      <YAxis dataKey="name" type="category" tick={{ fill: '#7a9abf', fontSize: 11 }} axisLine={false} tickLine={false} width={90} />
                      <Tooltip contentStyle={{ backgroundColor: '#102034', border: '1px solid #1b2b3f', borderRadius: '12px', color: '#d3e4fe', fontSize: 12 }} cursor={{ fill: 'rgba(195,244,0,0.04)' }} />
                      <Bar dataKey="checkIns" name="Check-ins" fill="#c3f400" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </>
  );
}
