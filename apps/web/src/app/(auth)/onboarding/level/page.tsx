'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { updateFitnessProfile } from '@/lib/auth';
import '@/lib/api';
import type { FitnessLevel } from '@/lib/auth';

const LEVELS: { value: FitnessLevel; label: string; desc: string }[] = [
  { value: 'BEGINNER', label: 'Debutant', desc: 'Je debute ou je reprends apres une pause' },
  { value: 'INTERMEDIATE', label: 'Intermediaire', desc: 'Je pratique regulierement' },
  { value: 'ADVANCED', label: 'Avance', desc: "Je m'entraine plusieurs fois par semaine" },
  { value: 'ATHLETE', label: 'Athlete', desc: "Je m'entraine intensivement" },
];

export default function OnboardingLevelPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<FitnessLevel | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleContinue() {
    if (!selected) return;
    setLoading(true);
    try {
      await updateFitnessProfile({ level: selected });
      router.push('/onboarding/frequency');
    } catch {
      router.push('/onboarding/frequency');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <div className="text-center">
          <span className="font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-primary">
            Etape 3/4
          </span>
          <h1 className="mt-3 font-kt-display text-2xl font-bold text-white">
            Ton niveau
          </h1>
          <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant">
            Comment evalues-tu ton niveau actuel ?
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {LEVELS.map((level) => (
            <button
              key={level.value}
              onClick={() => setSelected(level.value)}
              className={`w-full rounded-xl border p-4 text-left transition-all ${
                selected === level.value
                  ? 'border-kt-primary bg-kt-primary/10'
                  : 'border-kt-border bg-kt-surface hover:border-kt-border-bright'
              }`}
            >
              <p className="font-kt-display text-sm font-bold text-white">
                {level.label}
              </p>
              <p className="mt-1 font-kt-body text-xs text-kt-on-surface-variant">
                {level.desc}
              </p>
            </button>
          ))}
        </div>

        <div className="mt-8">
          <Button
            onClick={handleContinue}
            disabled={!selected || loading}
            className="w-full"
          >
            {loading ? 'Enregistrement...' : 'Continuer'}
          </Button>
        </div>
      </Card>
    </AuthShell>
  );
}
