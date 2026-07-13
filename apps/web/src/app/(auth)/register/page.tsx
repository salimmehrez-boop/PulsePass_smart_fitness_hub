'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { register as apiRegister } from '@/lib/auth';
import '@/lib/api';

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const invitationToken = searchParams.get('invitation') ?? '';
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!invitationToken) throw new Error("Une invitation d'entreprise valide est requise.");
      await apiRegister({ email, password, firstName, lastName, invitationToken });
      router.push('/onboarding/goals');
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors de l'inscription");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <h1 className="text-center font-kt-display text-2xl font-bold text-white">
          Activer mon invitation
        </h1>
        <p className="mt-2 text-center font-kt-body text-sm text-kt-on-surface-variant">
          Accès réservé aux employés invités par leur entreprise
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {!invitationToken && (
            <div className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
              <p className="font-kt-mono text-xs text-kt-error">
                Ouvrez le lien d&apos;invitation envoyé par votre entreprise.
              </p>
            </div>
          )}
          {error && (
            <div className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
              <p className="font-kt-mono text-xs text-kt-error">{error}</p>
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <Input
              label="Prenom"
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              placeholder="Jean"
              required
            />
            <Input
              label="Nom"
              value={lastName}
              onChange={e => setLastName(e.target.value)}
              placeholder="Dupont"
              required
            />
          </div>

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="jean.dupont@email.com"
            required
            autoComplete="email"
          />
          <Input
            label="Mot de passe"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="8 caracteres minimum"
            required
            minLength={8}
            autoComplete="new-password"
          />

          <Button type="submit" disabled={loading || !invitationToken} className="w-full">
            {loading ? 'Creation...' : 'Creer mon compte'}
          </Button>
        </form>

        <p className="mt-6 text-center font-kt-body text-sm text-kt-on-surface-variant">
          Deja un compte ?{' '}
          <Link href="/login" className="font-semibold text-kt-primary hover:underline">
            Se connecter
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
