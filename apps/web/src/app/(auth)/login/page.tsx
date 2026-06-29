'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { login as apiLogin } from '@/lib/auth';
import '@/lib/api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiLogin({ email, password });
      router.push('/home');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de connexion');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <h1 className="text-center font-kt-display text-2xl font-bold text-white">
          Connexion
        </h1>
        <p className="mt-2 text-center font-kt-body text-sm text-kt-on-surface-variant">
          Connecte-toi pour acceder a ton compte
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          {error && (
            <div role="alert" className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
              <p className="font-kt-mono text-xs text-kt-error">{error}</p>
            </div>
          )}

          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="utilisateur@pulsepass.app"
            required
            autoComplete="email"
          />
          <Input
            label="Mot de passe"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete="current-password"
          />

          <div className="flex items-center justify-between">
            <Link
              href="/forgot-password"
              className="font-kt-mono text-xs text-kt-on-surface-variant hover:text-kt-primary"
            >
              Mot de passe oublie ?
            </Link>
          </div>

          <Button
            type="submit"
            disabled={loading}
            className="w-full"
          >
            {loading ? 'Connexion...' : 'Se connecter'}
          </Button>
        </form>

        <p className="mt-6 text-center font-kt-body text-sm text-kt-on-surface-variant">
          Pas encore de compte ?{' '}
          <Link href="/register" className="font-semibold text-kt-primary hover:underline">
            S&apos;inscrire
          </Link>
        </p>
      </Card>
    </AuthShell>
  );
}
