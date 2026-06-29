'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import {
  getProfile,
  getFitnessProfile,
  type UserProfile,
  type FitnessProfile,
} from '@pulsepass/api-client';
import '@/lib/api';

const GOAL_LABELS: Record<string, string> = {
  WEIGHT_LOSS: 'Perte de poids', MUSCLE_GAIN: 'Prise de muscle',
  ENDURANCE: 'Endurance', FLEXIBILITY: 'Flexibilite', WELLNESS: 'Bien-etre',
};
const LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Debutant', INTERMEDIATE: 'Intermediaire', ADVANCED: 'Avance', ATHLETE: 'Athlete',
};
const FREQ_LABELS: Record<string, string> = {
  DAILY: 'Quotidien', THREE_WEEK: '3x/semaine', TWO_WEEK: '2x/semaine',
  WEEKLY: '1x/semaine', OCCASIONAL: 'Occasionnel',
};

export default function ProfilePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [fitness, setFitness] = useState<FitnessProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getProfile().then(setProfile).catch(() => {}),
      getFitnessProfile().then(setFitness).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <Shell>
        <PageHeader title="Profil" subtitle="Chargement..." />
        <div className="flex items-center justify-center p-12">
          <p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <PageHeader title="Profil" />

      <div className="space-y-6 p-8">
        {profile && (
          <Card>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-kt-primary/20">
                <span className="font-kt-display text-2xl font-bold text-kt-primary">
                  {profile.firstName?.[0] ?? profile.email[0].toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="font-kt-display text-xl font-bold text-white">
                  {profile.firstName ?? ''} {profile.lastName ?? ''}
                </h2>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant">{profile.email}</p>
                <p className="mt-1 font-kt-mono text-xs text-kt-primary uppercase">{profile.role}</p>
              </div>
            </div>
          </Card>
        )}

        {fitness && (
          <Card>
            <h3 className="font-kt-display text-lg font-bold text-white">Profil fitness</h3>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Objectifs</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {fitness.goals.map((g) => (
                    <span key={g} className="rounded-full bg-kt-primary/10 px-3 py-1 font-kt-mono text-xs text-kt-primary">
                      {GOAL_LABELS[g] ?? g}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Niveau</p>
                <p className="mt-1 font-kt-body text-sm text-kt-on-surface">{LEVEL_LABELS[fitness.level] ?? fitness.level}</p>
              </div>
              <div>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Frequence</p>
                <p className="mt-1 font-kt-body text-sm text-kt-on-surface">{FREQ_LABELS[fitness.frequency] ?? fitness.frequency}</p>
              </div>
              <div>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant uppercase">Activites</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {fitness.activities.map((a) => (
                    <span key={a} className="rounded-full bg-kt-tertiary/10 px-3 py-1 font-kt-mono text-xs text-kt-tertiary">{a}</span>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}
      </div>
    </Shell>
  );
}
