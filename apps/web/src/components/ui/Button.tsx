import type { ButtonHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-kt-primary text-kt-on-primary hover:bg-lime-300 border-transparent shadow-[0_0_16px_rgba(195,244,0,0.25)] hover:shadow-[0_0_24px_rgba(195,244,0,0.4)]',
  secondary:
    'border-kt-border-bright text-kt-on-surface hover:border-kt-primary hover:text-kt-primary bg-transparent',
  ghost:
    'border-transparent text-kt-on-surface-variant hover:text-kt-on-surface bg-transparent hover:bg-kt-surface-high',
  danger:
    'border-kt-error/30 text-kt-error hover:bg-kt-error/10 bg-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-xs gap-1.5',
  md: 'px-6 py-3 text-sm gap-2',
  lg: 'px-8 py-4 text-base gap-2.5',
};

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  className = '',
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center rounded-full font-kt-mono font-bold uppercase tracking-wider transition-all duration-200 border focus-visible:ring-2 focus-visible:ring-kt-primary focus-visible:ring-offset-2 focus-visible:ring-offset-kt-bg ${variantClasses[variant]} ${sizeClasses[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:scale-[1.02] active:scale-[0.98]'} ${className}`}
      disabled={disabled}
      {...props}
    >
      {leftIcon && <span className="shrink-0" aria-hidden="true">{leftIcon}</span>}
      {children}
      {rightIcon && <span className="shrink-0" aria-hidden="true">{rightIcon}</span>}
    </button>
  );
}
