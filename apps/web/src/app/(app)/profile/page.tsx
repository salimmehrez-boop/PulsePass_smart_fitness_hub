'use client';

import { useEffect, useState } from 'react';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getProfile,
  getFitnessProfile,
  type UserProfile,
  type FitnessProfile,
} from '@pulsepass/api-client';
import '@/lib/api';
import { UserCircle, Target, BarChart3, Calendar, Dumbbell, Shield, ShieldCheck } from 'lucide-react';

const GOAL_LABELS: Record<string, string> = {
  WEIGHT_LOSS: 'Perte de poids', MUSCLE_GAIN: 'Prise de muscle',
  ENDURANCE: 'Endurance', FLEXIBILITY: 'Flexibilité', WELLNESS: 'Bien-être',
};
const LEVEL_MAP: Record<string, { label: string; color: string }> = {
  BEGINNER:     { label: 'Débutant', color: 'text-kt-success bg-kt-success/15' },
  INTERMEDIATE: { label: 'Intermédiaire', color: 'text-kt-primary bg-kt-primary/15' },
  ADVANCED:     { label: 'Avancé', color: 'text-kt-warning bg-kt-warning/15' },
  ATHLETE:      { label: 'Athlète', color: 'text-kt-error bg-kt-error/15' },
};
const FREQ_LABELS: Record<string, string> = {
  DAILY: 'Tous les jours', THREE_WEEK: '3x / semaine', TWO_WEEK: '2x / semaine',
  WEEKLY: '1x / semaine', OCCASIONAL: 'Occasionnel',
};
const ACTIVITY_COLORS: Record<string, string> = {
  YOGA: 'bg-kt-data-purple/15 text-kt-data-purple',
  PADEL: 'bg-kt-primary/15 text-kt-primary',
  SWIMMING: 'bg-kt-tertiary/15 text-kt-tertiary',
  CROSSFIT: 'bg-kt-error/15 text-kt-error',
  RUNNING: 'bg-kt-warning/15 text-kt-warning',
  PILATES: 'bg-kt-data-blue/15 text-kt-data-blue',
  MUSCULATION: 'bg-kt-success/15 text-kt-success',
  BOXING: 'bg-kt-error/15 text-kt-error',
  DANCE: 'bg-kt-data-purple/15 text-kt-data-purple',
};
const ROLE_META: Record<string, { icon: React.ElementType; label: string; color: string }> = {
  ADMIN:   { icon: ShieldCheck, label: 'Administrateur', color: 'text-kt-warning' },
  PARTNER: { icon: Shield, label: 'Partenaire', color: 'text-kt-tertiary' },
  USER:    { icon: UserCircle, label: 'Membre', color: 'text-kt-primary' },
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
        <div className="p-8"><PageSkeleton cards={2} rows={2} /></div>
      </Shell>
    );
  }

  const initials = profile
    ? ((profile.firstName?.[0] ?? '') + (profile.lastName?.[0] ?? '')).toUpperCase() || profile.email[0].toUpperCase()
    : '?';
  const fullName = profile
    ? [profile.firstName, profile.lastName].filter(Boolean).join(' ')
    : '';
  const role = profile?.role ?? 'USER';
  const roleMeta = ROLE_META[role] ?? ROLE_META.USER;
  const RoleIcon = roleMeta.icon;
  const levelInfo = fitness ? LEVEL_MAP[fitness.level] ?? { label: fitness.level, color: 'text-kt-on-surface bg-kt-surface-highest' } : null;

  return (
    <Shell>
      <PageHeader title="Profil" subtitle="Informations & préférences fitness" />

      <div className="space-y-6 p-8 max-w-3xl">
        {/* Identity card */}
        {profile && (
          <Card className="relative overflow-hidden">
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-kt-primary/8 blur-3xl" aria-hidden="true" />
            <div className="flex items-center gap-5">
              {/* Avatar */}
              <div className="relative shrink-0">
                <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-kt-primary/20 ring-2 ring-kt-primary/30">
                  <span className="font-kt-display text-3xl font-extrabold text-kt-primary">
                    {initials}
                  </span>
                </div>
                <div className={`absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-kt-bg border-2 border-kt-border ${roleMeta.color}`}>
                  <RoleIcon size={13} aria-hidden="true" />
                </div>
              </div>

              <div className="flex-1 min-w-0">
                <h2 className="font-kt-display text-2xl font-bold text-white">{fullName || '—'}</h2>
                <p className="font-kt-mono text-sm text-kt-on-surface-variant">{profile.email}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  <RoleIcon size={12} className={roleMeta.color} aria-hidden="true" />
                  <span className={`font-kt-mono text-xs font-bold uppercase tracking-wider ${roleMeta.color}`}>
                    {roleMeta.label}
                  </span>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Fitness profile */}
        {fitness && (
          <Card>
            <h3 className="mb-5 flex items-center gap-2 font-kt-display text-lg font-bold text-white">
              <Dumbbell size={18} className="text-kt-primary" aria-hidden="true" />
              Profil fitness
            </h3>

            <div className="grid gap-6 sm:grid-cols-2">
              {/* Level */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant">
                  <BarChart3 size={11} aria-hidden="true" /> Niveau
                </p>
                {levelInfo && (
                  <span className={`inline-block rounded-xl px-3 py-1.5 font-kt-display text-sm font-bold ${levelInfo.color}`}>
                    {levelInfo.label}
                  </span>
                )}
              </div>

              {/* Frequency */}
              <div>
                <p className="mb-2 flex items-center gap-1.5 font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant">
                  <Calendar size={11} aria-hidden="true" /> Fréquence
                </p>
                <p className="font-kt-body text-sm text-kt-on-surface">
                  {FREQ_LABELS[fitness.frequency] ?? fitness.frequency}
                </p>
              </div>

              {/* Goals */}
              <div className="sm:col-span-2">
                <p className="mb-2 flex items-center gap-1.5 font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant">
                  <Target size={11} aria-hidden="true" /> Objectifs
                </p>
                <div className="flex flex-wrap gap-2">
                  {fitness.goals.map((g) => (
                    <span key={g} className="rounded-xl bg-kt-primary/10 px-3 py-1.5 font-kt-mono text-xs font-semibold text-kt-primary">
                      {GOAL_LABELS[g] ?? g}
                    </span>
                  ))}
                </div>
              </div>

              {/* Activities */}
              <div className="sm:col-span-2">
                <p className="mb-2 flex items-center gap-1.5 font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-on-surface-variant">
                  <Dumbbell size={11} aria-hidden="true" /> Activités pratiquées
                </p>
                <div className="flex flex-wrap gap-2">
                  {fitness.activities.map((a) => (
                    <span key={a} className={`rounded-xl px-3 py-1.5 font-kt-mono text-xs font-bold uppercase tracking-wider ${ACTIVITY_COLORS[a] ?? 'bg-kt-surface-highest text-kt-on-surface-variant'}`}>
                      {a}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Card>
        )}

        {!profile && !fitness && (
          <Card>
            <p className="text-center font-kt-mono text-sm text-kt-on-surface-variant">
              Impossible de charger le profil.
            </p>
          </Card>
        )}
      </div>
    </Shell>
  );
}
