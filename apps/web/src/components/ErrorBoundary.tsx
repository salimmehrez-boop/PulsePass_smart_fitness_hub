'use client';

import { Component, type ReactNode } from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="flex min-h-screen items-center justify-center p-8">
          <Card padding="lg" className="max-w-md text-center">
            <div className="mb-4 text-5xl">⚠️</div>
            <h1 className="font-kt-display text-xl font-bold text-white">Une erreur est survenue</h1>
            <p className="mt-3 font-kt-body text-sm text-kt-on-surface-variant leading-relaxed">
              {this.state.error?.message ?? 'Erreur inattendue. Veuillez reessayer.'}
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Button onClick={() => this.setState({ hasError: false, error: null })}>
                Reessayer
              </Button>
              <Link href="/home">
                <Button variant="secondary" className="w-full">Retour a l&apos;accueil</Button>
              </Link>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
