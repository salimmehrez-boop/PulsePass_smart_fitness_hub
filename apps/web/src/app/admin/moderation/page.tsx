'use client';

import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';

const fakeReports = [
  { id:'1', reporter:'user@test.com', target:'spam@test.com', reason:'SPAM', date:'2026-06-28', status:'PENDING' },
  { id:'2', reporter:'user2@test.com', target:'fake@test.com', reason:'FAKE_PROFILE', date:'2026-06-28', status:'PENDING' },
  { id:'3', reporter:'user3@test.com', target:'harass@test.com', reason:'HARASSMENT', date:'2026-06-27', status:'RESOLVED' },
];

export default function AdminModerationPage() {
  return (<>
    <PageHeader title="Moderation" subtitle={`${fakeReports.length} signalements`} />
    <div className="space-y-3 p-8">
      {fakeReports.map(r=><Card key={r.id} padding="sm"><div className="flex items-center justify-between">
        <div><div className="flex items-center gap-2"><span className={`inline-block h-2 w-2 rounded-full ${r.status==='PENDING'?'bg-kt-warning':'bg-kt-success'}`}/><span className="font-kt-display text-sm font-bold text-white">{r.reason}</span></div>
        <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">Signale par {r.reporter} • Cible: {r.target}</p><p className="font-kt-mono text-xs text-kt-on-surface-variant">{r.date}</p></div>
        <span className={`rounded-full px-3 py-1 font-kt-mono text-xs font-semibold uppercase ${r.status==='PENDING'?'bg-kt-warning/15 text-kt-warning':'bg-kt-success/15 text-kt-success'}`}>{r.status}</span>
      </div></Card>)}
    </div>
  </>);
}
