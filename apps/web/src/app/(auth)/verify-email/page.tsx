'use client';

import { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { AuthShell } from '@/components/layout/AuthShell';
import { Card } from '@/components/ui/Card';

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');

  return (
    <AuthShell>
      <Card padding="lg">
        <h1 className="text-center font-kt-display text-2xl font-bold text-white">
          Verification d&apos;email
        </h1>

        <div className="mt-6 text-center">
          {token ? (
            <>
              <div className="mb-4 text-4xl">✅</div>
              <p className="font-kt-body text-sm text-kt-on-surface-variant">
                Ton email a ete verifie avec succes.
              </p>
            </>
          ) : (
            <>
              <div className="mb-4 text-4xl">📧</div>
              <p className="font-kt-body text-sm text-kt-on-surface-variant">
                Verifie ta boite mail et clique sur le lien de verification.
              </p>
            </>
          )}
          <Link
            href="/login"
            className="mt-6 inline-block font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-primary hover:underline"
          >
            Se connecter
          </Link>
        </div>
      </Card>
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={
      <AuthShell>
        <Card padding="lg">
          <p className="text-center font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p>
        </Card>
      </AuthShell>
    }>
      <VerifyEmailContent />
    </Suspense>
  );
}
