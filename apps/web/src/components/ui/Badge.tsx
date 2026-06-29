interface BadgeProps {
  variant?: 'success' | 'warning' | 'error' | 'info' | 'default';
  children: React.ReactNode;
}

const variantClasses = {
  success: 'bg-kt-success/15 text-kt-success',
  warning: 'bg-kt-warning/15 text-kt-warning',
  error: 'bg-kt-error/15 text-kt-error',
  info: 'bg-kt-tertiary/15 text-kt-tertiary',
  default: 'bg-kt-primary/15 text-kt-primary',
};

export function Badge({ variant = 'default', children }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-3 py-1 font-kt-mono text-xs font-semibold uppercase tracking-wider ${variantClasses[variant]}`}
    >
      {children}
    </span>
  );
}
