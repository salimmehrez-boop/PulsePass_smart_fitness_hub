'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { getBadges, type Badge } from '@pulsepass/api-client';
import '@/lib/api';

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

  return (
    <Shell>
      <PageHeader
        title="Badges"
        subtitle={`${earned.length} obtenus / ${badges.length} au total`}
      />
      <div className="space-y-8 p-8">
        {loading ? (
          <Card>
            <p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p>
          </Card>
        ) : (
          <>
            {earned.length > 0 && (
              <div>
                <h3 className="mb-4 font-kt-display text-lg font-bold text-white">Obtenus</h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {earned.map((b) => (
                    <Card key={b.id}>
                      <div className="flex items-center gap-4">
                        <span className="text-3xl">🏅</span>
                        <div>
                          <p className="font-kt-display text-sm font-bold text-white">{b.name}</p>
                          <p className="font-kt-mono text-xs text-kt-on-surface-variant">{b.description}</p>
                          <p className="mt-1 font-kt-mono text-xs text-kt-success">+{b.creditReward} credits</p>
                          {b.earnedAt && (
                            <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                              {new Date(b.earnedAt).toLocaleDateString('fr-FR')}
                            </p>
                          )}
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {locked.length > 0 && (
              <div>
                <h3 className="mb-4 font-kt-display text-lg font-bold text-white">A debloquer</h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {locked.map((b) => (
                    <Card key={b.id} className="opacity-50">
                      <div className="flex items-center gap-4">
                        <span className="text-3xl">🔒</span>
                        <div>
                          <p className="font-kt-display text-sm font-bold text-white">{b.name}</p>
                          <p className="font-kt-mono text-xs text-kt-on-surface-variant">{b.description}</p>
                          <p className="mt-1 font-kt-mono text-xs text-kt-warning">+{b.creditReward} credits</p>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {badges.length === 0 && (
              <Card>
                <p className="font-kt-mono text-sm text-kt-on-surface-variant">Aucun badge disponible.</p>
              </Card>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}
