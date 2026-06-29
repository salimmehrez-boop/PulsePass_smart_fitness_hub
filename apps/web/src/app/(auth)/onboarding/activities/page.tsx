'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { updateFitnessProfile } from '@/lib/auth';
import '@/lib/api';
import type { ActivityType } from '@/lib/auth';

const ACTIVITIES: { value: ActivityType; label: string }[] = [
  { value: 'YOGA', label: 'Yoga' },
  { value: 'PADEL', label: 'Padel' },
  { value: 'SWIMMING', label: 'Natation' },
  { value: 'CROSSFIT', label: 'CrossFit' },
  { value: 'RUNNING', label: 'Running' },
  { value: 'PILATES', label: 'Pilates' },
  { value: 'MUSCULATION', label: 'Musculation' },
  { value: 'BOXING', label: 'Boxe' },
  { value: 'DANCE', label: 'Danse' },
];

export default function OnboardingActivitiesPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<ActivityType[]>([]);
  const [loading, setLoading] = useState(false);

  function toggle(a: ActivityType) {
    setSelected((prev) =>
      prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a],
    );
  }

  async function handleContinue() {
    setLoading(true);
    try {
      await updateFitnessProfile({ activities: selected });
      router.push('/onboarding/level');
    } catch {
      router.push('/onboarding/level');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <div className="text-center">
          <span className="font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-primary">
            Etape 2/4
          </span>
          <h1 className="mt-3 font-kt-display text-2xl font-bold text-white">
            Tes activites
          </h1>
          <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant">
            Quelles activites t&apos;interessent ?
          </p>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          {ACTIVITIES.map((a) => (
            <button
              key={a.value}
              onClick={() => toggle(a.value)}
              className={`rounded-full px-5 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all ${
                selected.includes(a.value)
                  ? 'bg-kt-primary text-kt-on-primary'
                  : 'border border-kt-border-bright text-kt-on-surface-variant hover:border-kt-primary hover:text-kt-on-surface'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>

        <div className="mt-8">
          <Button
            onClick={handleContinue}
            disabled={selected.length === 0 || loading}
            className="w-full"
          >
            {loading ? 'Enregistrement...' : 'Continuer'}
          </Button>
        </div>
      </Card>
    </AuthShell>
  );
}
