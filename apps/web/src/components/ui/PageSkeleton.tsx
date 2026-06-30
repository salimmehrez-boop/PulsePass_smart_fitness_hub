export function PageSkeleton({ cards = 4, rows = 3 }: { cards?: number; rows?: number }) {
  return (
    <div className="space-y-6 p-8 animate-pulse" aria-busy="true" aria-label="Chargement...">
      <div className={`grid gap-4 sm:grid-cols-${Math.min(cards, 4)}`}>
        {Array.from({ length: cards }).map((_, i) => (
          <div key={i} className="h-28 rounded-2xl bg-kt-surface-mid border border-kt-border" />
        ))}
      </div>
      <div className="rounded-2xl border border-kt-border bg-kt-surface-mid overflow-hidden">
        <div className="h-12 border-b border-kt-border bg-kt-surface-high/50" />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="flex items-center gap-4 px-6 py-4 border-b border-kt-border last:border-0">
            <div className="h-9 w-9 rounded-full bg-kt-surface-high shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-40 rounded bg-kt-surface-high" />
              <div className="h-2.5 w-24 rounded bg-kt-surface-highest" />
            </div>
            <div className="h-7 w-16 rounded-full bg-kt-surface-high" />
          </div>
        ))}
      </div>
    </div>
  );
}
