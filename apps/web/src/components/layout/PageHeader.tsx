'use client';

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-kt-border bg-kt-surface px-8 py-5">
      <div>
        <h1 className="font-kt-display text-2xl font-bold text-white">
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
