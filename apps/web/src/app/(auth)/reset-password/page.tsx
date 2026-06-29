'use client';

import { useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { resetPassword } from '@/lib/auth';
import '@/lib/api';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token') ?? '';

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await resetPassword({ token, password });
      setSuccess(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur lors de la reinitialisation',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <h1 className="text-center font-kt-display text-2xl font-bold text-white">
          Nouveau mot de passe
        </h1>

        {success ? (
          <div className="mt-6 text-center">
            <div className="mb-4 text-4xl">✅</div>
            <p className="font-kt-body text-sm text-kt-on-surface-variant">
              Ton mot de passe a ete reinitialise avec succes.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-block font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-primary hover:underline"
            >
              Se connecter
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {!token && (
              <div className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
                <p className="font-kt-mono text-xs text-kt-error">
                  Token de reinitialisation manquant.
                </p>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
                <p className="font-kt-mono text-xs text-kt-error">{error}</p>
              </div>
            )}

            <Input
              label="Nouveau mot de passe"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="8 caracteres minimum"
              required
              minLength={8}
            />

            <Button type="submit" disabled={loading || !token} className="w-full">
              {loading ? 'Reinitialisation...' : 'Reinitialiser'}
            </Button>

            <p className="text-center font-kt-body text-sm text-kt-on-surface-variant">
              <Link
                href="/login"
                className="font-semibold text-kt-primary hover:underline"
              >
                Retour a la connexion
              </Link>
            </p>
          </form>
        )}
      </Card>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <AuthShell>
        <Card padding="lg">
          <p className="text-center font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p>
        </Card>
      </AuthShell>
    }>
      <ResetPasswordForm />
    </Suspense>
  );
}
