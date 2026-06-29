'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { forgotPassword } from '@/lib/auth';
import '@/lib/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await forgotPassword({ email });
      setSent(true);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Erreur lors de l'envoi",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell>
      <Card padding="lg">
        <h1 className="text-center font-kt-display text-2xl font-bold text-white">
          Mot de passe oublie
        </h1>

        {sent ? (
          <div className="mt-6 text-center">
            <div className="mb-4 text-4xl">✉️</div>
            <p className="font-kt-body text-sm text-kt-on-surface-variant">
              Si un compte existe avec l&apos;adresse{' '}
              <strong className="text-kt-on-surface">{email}</strong>, tu
              recevras un email avec les instructions pour reinitialiser ton mot
              de passe.
            </p>
            <Link
              href="/login"
              className="mt-6 inline-block font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-primary hover:underline"
            >
              Retour a la connexion
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {error && (
              <div className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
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
            />

            <Button type="submit" disabled={loading} className="w-full">
              {loading ? 'Envoi...' : 'Reinitialiser le mot de passe'}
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
