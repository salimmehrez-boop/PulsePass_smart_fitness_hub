import type { ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-kt-primary text-kt-on-primary hover:bg-lime-300 border-transparent',
  secondary:
    'border-kt-border-bright text-kt-on-surface hover:border-kt-primary hover:text-kt-primary bg-transparent',
  ghost:
    'border-transparent text-kt-on-surface-variant hover:text-kt-on-surface bg-transparent',
};

export function Button({
  variant = 'primary',
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 font-kt-mono text-sm font-bold uppercase tracking-wider transition-all duration-200 border focus-visible:ring-2 focus-visible:ring-kt-primary focus-visible:ring-offset-2 focus-visible:ring-offset-kt-bg ${variantClasses[variant]} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]'} ${className}`}
      disabled={disabled}
      {...props}
    >
      {children}
    </button>
  );
}
