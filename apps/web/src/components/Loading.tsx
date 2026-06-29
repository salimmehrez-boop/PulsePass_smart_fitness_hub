import { Card } from '@/components/ui/Card';

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center p-8">
      <div className="text-center">
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-kt-primary/20">
          <div className="h-8 w-8 animate-pulse rounded-lg bg-kt-primary" />
        </div>
        <p className="font-kt-mono text-sm text-kt-on-surface-variant">
          Chargement...
        </p>
      </div>
    </div>
  );
}

export function LoadingCard() {
  return (
    <Card>
      <div className="animate-pulse space-y-3">
        <div className="h-4 w-3/4 rounded bg-kt-surface-highest" />
        <div className="h-3 w-1/2 rounded bg-kt-surface-highest" />
        <div className="h-3 w-2/3 rounded bg-kt-surface-highest" />
      </div>
    </Card>
  );
}

export function LoadingPage() {
  return (
    <div className="space-y-4 p-8">
      <LoadingCard />
      <div className="grid gap-4 sm:grid-cols-3">
        <LoadingCard />
        <LoadingCard />
        <LoadingCard />
      </div>
      <LoadingCard />
    </div>
  );
}
