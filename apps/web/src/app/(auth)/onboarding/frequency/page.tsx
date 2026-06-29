'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { updateFitnessProfile } from '@/lib/auth';
import '@/lib/api';
import type { Frequency } from '@/lib/auth';

const FREQUENCIES: { value: Frequency; label: string; desc: string }[] = [
  { value: 'DAILY', label: 'Quotidien', desc: 'Tous les jours' },
  { value: 'THREE_WEEK', label: '3x / semaine', desc: 'Trois fois par semaine' },
  { value: 'TWO_WEEK', label: '2x / semaine', desc: 'Deux fois par semaine' },
  { value: 'WEEKLY', label: '1x / semaine', desc: 'Une fois par semaine' },
  { value: 'OCCASIONAL', label: 'Occasionnel', desc: 'De temps en temps' },
];

export default function OnboardingFrequencyPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<Frequency | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleFinish() {
    if (!selected) return;
    setLoading(true);
    try {
      await updateFitnessProfile({ frequency: selected });
      router.push('/home');
    } catch {
      router.push('/home');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <div className="text-center">
          <span className="font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-primary">
            Etape 4/4
          </span>
          <h1 className="mt-3 font-kt-display text-2xl font-bold text-white">
            Ta frequence
          </h1>
          <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant">
            A quelle frequence souhaites-tu t&apos;entrainer ?
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {FREQUENCIES.map((freq) => (
            <button
              key={freq.value}
              onClick={() => setSelected(freq.value)}
              className={`w-full rounded-xl border p-4 text-left transition-all ${
                selected === freq.value
                  ? 'border-kt-primary bg-kt-primary/10'
                  : 'border-kt-border bg-kt-surface hover:border-kt-border-bright'
              }`}
            >
              <p className="font-kt-display text-sm font-bold text-white">
                {freq.label}
              </p>
              <p className="mt-1 font-kt-body text-xs text-kt-on-surface-variant">
                {freq.desc}
              </p>
            </button>
          ))}
        </div>

        <div className="mt-8">
          <Button
            onClick={handleFinish}
            disabled={!selected || loading}
            className="w-full"
          >
            {loading ? 'Finalisation...' : 'Terminer'}
          </Button>
        </div>
      </Card>
    </AuthShell>
  );
}
