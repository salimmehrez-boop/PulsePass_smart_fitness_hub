import type { HTMLAttributes } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'sm' | 'md' | 'lg';
  glow?: boolean;
}

const paddingClasses = {
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

export function Card({
  padding = 'md',
  glow = false,
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl border border-kt-border bg-kt-surface-mid transition-all duration-200 hover:border-kt-primary/25 hover:shadow-[0_0_24px_-4px_rgba(195,244,0,0.08)] ${glow ? 'shadow-[0_0_32px_-8px_rgba(195,244,0,0.12)] border-kt-primary/20' : ''} ${paddingClasses[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
