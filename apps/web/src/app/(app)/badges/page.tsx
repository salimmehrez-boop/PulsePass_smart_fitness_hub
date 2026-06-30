'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import { getBadges, type Badge } from '@pulsepass/api-client';
import '@/lib/api';
import { Award, Lock, Zap, CheckCircle2 } from 'lucide-react';

export default function BadgesPage() {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBadges()
      .then(setBadges)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const earned = badges.filter((b) => b.earned);
  const locked = badges.filter((b) => !b.earned);
  const totalCredits = earned.reduce((s, b) => s + b.creditReward, 0);

  if (loading) {
    return (
      <Shell>
        <PageHeader title="Badges" subtitle="Chargement..." />
        <div className="p-8"><PageSkeleton cards={6} rows={0} /></div>
      </Shell>
    );
  }

  return (
    <Shell>
      <PageHeader
        title="Badges"
        subtitle={`${earned.length} obtenu${earned.length > 1 ? 's' : ''} / ${badges.length} au total`}
      />

      <div className="space-y-8 p-8">
        {badges.length === 0 ? (
          <EmptyState
            icon={Award}
            title="Aucun badge disponible"
            description="Les badges apparaîtront ici au fur et à mesure de votre progression."
          />
        ) : (
          <>
            {/* Progress summary */}
            {badges.length > 0 && (
              <div className="flex items-center gap-6 rounded-2xl border border-kt-border bg-kt-surface-mid px-6 py-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-kt-primary/15">
                  <Award size={24} className="text-kt-primary" aria-hidden="true" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-kt-mono text-xs text-kt-on-surface-variant">Progression</span>
                    <span className="font-kt-mono text-xs font-bold text-kt-primary">
                      {earned.length}/{badges.length}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-kt-surface-highest">
                    <div
                      className="h-full rounded-full bg-kt-primary shadow-[0_0_8px_rgba(195,244,0,0.4)] transition-all duration-500"
                      style={{ width: `${badges.length > 0 ? (earned.length / badges.length) * 100 : 0}%` }}
                      role="progressbar"
                      aria-valuenow={earned.length}
                      aria-valuemax={badges.length}
                    />
                  </div>
                </div>
                {totalCredits > 0 && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Zap size={14} className="text-kt-success" aria-hidden="true" />
                    <span className="font-kt-display text-lg font-extrabold text-kt-success tabular-nums">
                      +{totalCredits}
                    </span>
                    <span className="font-kt-mono text-xs text-kt-on-surface-variant">CR</span>
                  </div>
                )}
              </div>
            )}

            {/* Earned badges */}
            {earned.length > 0 && (
              <section>
                <h3 className="mb-4 flex items-center gap-2 font-kt-display text-base font-bold text-white">
                  <CheckCircle2 size={16} className="text-kt-success" aria-hidden="true" />
                  Obtenus
                  <span className="rounded-full bg-kt-success/15 px-2 py-0.5 font-kt-mono text-[10px] font-bold text-kt-success">
                    {earned.length}
                  </span>
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {earned.map((b) => (
                    <Card key={b.id} className="relative overflow-hidden border-kt-success/20 shadow-[0_0_16px_-4px_rgba(0,200,100,0.12)]">
                      <div className="pointer-events-none absolute -right-4 -top-4 h-16 w-16 rounded-full bg-kt-success/10 blur-2xl" aria-hidden="true" />
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-kt-success/15">
                          <Award size={22} className="text-kt-success" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-kt-display text-sm font-bold text-white">{b.name}</p>
                          <p className="mt-0.5 font-kt-mono text-xs text-kt-on-surface-variant line-clamp-2">{b.description}</p>
                          <div className="mt-2 flex items-center justify-between">
                            <div className="flex items-center gap-1">
                              <Zap size={11} className="text-kt-success" aria-hidden="true" />
                              <span className="font-kt-mono text-xs font-semibold text-kt-success">+{b.creditReward} CR</span>
                            </div>
                            {b.earnedAt && (
                              <span className="font-kt-mono text-[10px] text-kt-on-surface-variant">
                                {new Date(b.earnedAt).toLocaleDateString('fr-FR')}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )}

            {/* Locked badges */}
            {locked.length > 0 && (
              <section>
                <h3 className="mb-4 flex items-center gap-2 font-kt-display text-base font-bold text-kt-on-surface-variant">
                  <Lock size={15} aria-hidden="true" />
                  À débloquer
                  <span className="rounded-full bg-kt-surface-highest px-2 py-0.5 font-kt-mono text-[10px]">
                    {locked.length}
                  </span>
                </h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {locked.map((b) => (
                    <Card key={b.id} className="opacity-60 transition-opacity hover:opacity-80">
                      <div className="flex items-start gap-4">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-kt-surface-highest">
                          <Lock size={18} className="text-kt-on-surface-variant" aria-hidden="true" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-kt-display text-sm font-bold text-white">{b.name}</p>
                          <p className="mt-0.5 font-kt-mono text-xs text-kt-on-surface-variant line-clamp-2">{b.description}</p>
                          <div className="mt-2 flex items-center gap-1">
                            <Zap size={11} className="text-kt-warning" aria-hidden="true" />
                            <span className="font-kt-mono text-xs font-semibold text-kt-warning">+{b.creditReward} CR</span>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}
