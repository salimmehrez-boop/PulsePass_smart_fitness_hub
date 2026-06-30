import type { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-kt-surface-highest bg-kt-surface-mid p-12 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-kt-surface-high text-kt-on-surface-variant mb-4">
        <Icon size={24} aria-hidden="true" />
      </div>
      <p className="font-kt-display text-base font-bold text-white">{title}</p>
      {description && <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant max-w-xs">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
