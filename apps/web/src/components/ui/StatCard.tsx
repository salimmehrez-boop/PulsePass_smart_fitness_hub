import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  sub?: string;
  icon: LucideIcon;
  color: 'primary' | 'tertiary' | 'warning' | 'error' | 'success' | 'purple' | 'blue';
  trend?: { value: number; label?: string };
}

const colorMap = {
  primary: { icon: 'text-kt-primary', bg: 'bg-kt-primary/15', glow: 'bg-kt-primary', value: 'text-kt-primary' },
  tertiary: { icon: 'text-kt-tertiary', bg: 'bg-kt-tertiary/15', glow: 'bg-kt-tertiary', value: 'text-kt-tertiary' },
  warning: { icon: 'text-kt-warning', bg: 'bg-kt-warning/15', glow: 'bg-kt-warning', value: 'text-kt-warning' },
  error: { icon: 'text-kt-error', bg: 'bg-kt-error/15', glow: 'bg-kt-error', value: 'text-kt-error' },
  success: { icon: 'text-kt-success', bg: 'bg-kt-success/15', glow: 'bg-kt-success', value: 'text-kt-success' },
  purple: { icon: 'text-kt-data-purple', bg: 'bg-kt-data-purple/15', glow: 'bg-kt-data-purple', value: 'text-kt-data-purple' },
  blue: { icon: 'text-kt-data-blue', bg: 'bg-kt-data-blue/15', glow: 'bg-kt-data-blue', value: 'text-kt-data-blue' },
};

export function StatCard({ label, value, sub, icon: Icon, color, trend }: StatCardProps) {
  const c = colorMap[color];
  return (
    <div className="relative overflow-hidden rounded-2xl border border-kt-border bg-kt-surface-mid p-6 transition-all duration-200 hover:border-kt-primary/20 hover:shadow-[0_0_24px_-4px_rgba(195,244,0,0.06)] group">
      <div className={`absolute -top-4 -right-4 h-20 w-20 rounded-full blur-2xl opacity-20 transition-opacity duration-300 group-hover:opacity-30 ${c.glow}`} aria-hidden="true" />
      <div className="flex items-start justify-between">
        <div className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${c.bg} ${c.icon}`}>
          <Icon size={20} aria-hidden="true" />
        </div>
        {trend !== undefined && (
          <span className={`font-kt-mono text-xs font-semibold ${trend.value >= 0 ? 'text-kt-success' : 'text-kt-error'}`}>
            {trend.value >= 0 ? '+' : ''}{trend.value.toFixed(0)}%
            {trend.label && <span className="block text-kt-on-surface-variant font-normal">{trend.label}</span>}
          </span>
        )}
      </div>
      <p className={`mt-4 font-kt-display text-3xl font-extrabold tabular-nums ${c.value}`}>{value}</p>
      <p className="mt-1 font-kt-mono text-xs uppercase tracking-wider text-kt-on-surface-variant">{label}</p>
      {sub && <p className="mt-0.5 font-kt-mono text-xs text-kt-on-surface-variant/60">{sub}</p>}
    </div>
  );
}
