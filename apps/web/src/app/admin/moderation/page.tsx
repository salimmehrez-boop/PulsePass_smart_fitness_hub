'use client';

import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ShieldAlert, CheckCheck, Clock } from 'lucide-react';

type ReportStatus = 'PENDING' | 'RESOLVED' | 'DISMISSED';

interface Report {
  id: string;
  reporter: string;
  target: string;
  reason: string;
  date: string;
  status: ReportStatus;
}

const REASON_LABELS: Record<string, string> = {
  SPAM: 'Spam',
  FAKE_PROFILE: 'Faux profil',
  HARASSMENT: 'Harcelement',
  INAPPROPRIATE: 'Contenu inapproprie',
};

const STATUS_META: Record<ReportStatus, { badge: 'warning' | 'success' | 'default'; icon: React.ElementType; label: string }> = {
  PENDING:   { badge: 'warning', icon: Clock, label: 'En attente' },
  RESOLVED:  { badge: 'success', icon: CheckCheck, label: 'Resolu' },
  DISMISSED: { badge: 'default', icon: CheckCheck, label: 'Rejete' },
};

const INITIAL_REPORTS: Report[] = [
  { id: '1', reporter: 'user@test.com', target: 'spam@test.com', reason: 'SPAM', date: '2026-06-28', status: 'PENDING' },
  { id: '2', reporter: 'user2@test.com', target: 'fake@test.com', reason: 'FAKE_PROFILE', date: '2026-06-28', status: 'PENDING' },
  { id: '3', reporter: 'user3@test.com', target: 'harass@test.com', reason: 'HARASSMENT', date: '2026-06-27', status: 'RESOLVED' },
];

export default function AdminModerationPage() {
  const [reports, setReports] = useState<Report[]>(INITIAL_REPORTS);
  const [filter, setFilter] = useState<ReportStatus | 'ALL'>('ALL');

  function updateStatus(id: string, status: ReportStatus) {
    setReports((prev) => prev.map((r) => r.id === id ? { ...r, status } : r));
  }

  const filtered = filter === 'ALL' ? reports : reports.filter((r) => r.status === filter);
  const pendingCount = reports.filter((r) => r.status === 'PENDING').length;

  return (
    <>
      <PageHeader
        title="Moderation"
        subtitle={`${reports.length} signalement${reports.length > 1 ? 's' : ''} · ${pendingCount} en attente`}
      />

      <div className="p-8 space-y-6">
        {/* Filter tabs */}
        <div className="flex gap-2 flex-wrap" role="group" aria-label="Filtrer par statut">
          {(['ALL', 'PENDING', 'RESOLVED', 'DISMISSED'] as const).map((f) => {
            const count = f === 'ALL' ? reports.length : reports.filter((r) => r.status === f).length;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-200 focus-visible:ring-2 focus-visible:ring-kt-primary ${
                  filter === f
                    ? 'bg-kt-surface-high text-white border border-kt-border-bright'
                    : 'text-kt-on-surface-variant hover:text-kt-on-surface hover:bg-kt-surface-high/50 border border-transparent'
                }`}
              >
                {f === 'ALL' ? 'Tous' : f === 'PENDING' ? 'En attente' : f === 'RESOLVED' ? 'Resolus' : 'Rejetes'}
                <span className={`rounded-full px-1.5 py-0.5 font-kt-mono text-[10px] ${
                  filter === f ? 'bg-kt-primary/20 text-kt-primary' : 'bg-kt-surface-highest text-kt-on-surface-variant'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Reports */}
        {filtered.length === 0 ? (
          <EmptyState icon={ShieldAlert} title="Aucun signalement" description="Aucun signalement ne correspond a ce filtre." />
        ) : (
          <div className="space-y-3">
            {filtered.map((r) => {
              const meta = STATUS_META[r.status];
              const StatusIcon = meta.icon;
              return (
                <div key={r.id} className="group rounded-2xl border border-kt-border bg-kt-surface-mid p-5 transition-all duration-200 hover:border-kt-primary/15 hover:bg-kt-surface-high">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex gap-4 flex-1 min-w-0">
                      {/* Status icon */}
                      <div className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        r.status === 'PENDING' ? 'bg-kt-warning/15 text-kt-warning' :
                        r.status === 'RESOLVED' ? 'bg-kt-success/15 text-kt-success' :
                        'bg-kt-surface-highest text-kt-on-surface-variant'
                      }`}>
                        <StatusIcon size={18} aria-hidden="true" />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-kt-display text-sm font-bold text-white">
                            {REASON_LABELS[r.reason] ?? r.reason}
                          </p>
                          <Badge variant={meta.badge}>{meta.label}</Badge>
                        </div>
                        <div className="mt-2 space-y-1">
                          <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                            <span className="text-kt-on-surface">Signale par</span> {r.reporter}
                          </p>
                          <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                            <span className="text-kt-on-surface">Cible</span> {r.target}
                          </p>
                          <p className="font-kt-mono text-xs text-kt-on-surface-variant">{r.date}</p>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    {r.status === 'PENDING' && (
                      <div className="flex gap-2 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => updateStatus(r.id, 'RESOLVED')}
                        >
                          Resoudre
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => updateStatus(r.id, 'DISMISSED')}
                        >
                          Rejeter
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
