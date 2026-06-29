'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { updateFitnessProfile } from '@/lib/auth';
import '@/lib/api';
import type { FitnessGoal } from '@/lib/auth';

const GOALS: { value: FitnessGoal; label: string; desc: string }[] = [
  { value: 'WEIGHT_LOSS', label: 'Perte de poids', desc: 'Brule des calories et affine ta silhouette' },
  { value: 'MUSCLE_GAIN', label: 'Prise de muscle', desc: 'Developpe ta masse musculaire' },
  { value: 'ENDURANCE', label: 'Endurance', desc: 'Ameliore ton cardio et ta resistance' },
  { value: 'FLEXIBILITY', label: 'Flexibilite', desc: 'Gagne en souplesse et mobilite' },
  { value: 'WELLNESS', label: 'Bien-etre', desc: 'Trouve ton equilibre corps-esprit' },
];

export default function OnboardingGoalsPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<FitnessGoal[]>([]);
  const [loading, setLoading] = useState(false);

  function toggle(goal: FitnessGoal) {
    setSelected((prev) =>
      prev.includes(goal) ? prev.filter((g) => g !== goal) : [...prev, goal],
    );
  }

  async function handleContinue() {
    setLoading(true);
    try {
      await updateFitnessProfile({ goals: selected });
      router.push('/onboarding/activities');
    } catch {
      router.push('/onboarding/activities');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <div className="text-center">
          <span className="font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-primary">
            Etape 1/4
          </span>
          <h1 className="mt-3 font-kt-display text-2xl font-bold text-white">
            Tes objectifs
          </h1>
          <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant">
            Quels sont tes objectifs fitness ? (plusieurs choix possibles)
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {GOALS.map((goal) => (
            <button
              key={goal.value}
              onClick={() => toggle(goal.value)}
              className={`w-full rounded-xl border p-4 text-left transition-all ${
                selected.includes(goal.value)
                  ? 'border-kt-primary bg-kt-primary/10'
                  : 'border-kt-border bg-kt-surface hover:border-kt-border-bright'
              }`}
            >
              <p className="font-kt-display text-sm font-bold text-white">
                {goal.label}
              </p>
              <p className="mt-1 font-kt-body text-xs text-kt-on-surface-variant">
                {goal.desc}
              </p>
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
