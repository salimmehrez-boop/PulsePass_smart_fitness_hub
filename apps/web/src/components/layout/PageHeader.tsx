'use client';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="relative flex items-center justify-between bg-kt-surface px-8 py-5">
      {/* Lime accent line at bottom */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-kt-primary/60 via-kt-primary/20 to-transparent" />

      <div>
        <h1 className="font-kt-display text-2xl font-bold text-white tracking-tight">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">
            {subtitle}
          </p>
        )}
      </div>

      {action && <div>{action}</div>}
    </div>
  );
}
