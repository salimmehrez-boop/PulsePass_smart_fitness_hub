'use client';

import { useState } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  id,
  type,
  className = '',
  ...props
}: InputProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === 'password';
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  const errorId = error ? `${inputId}-error` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="w-full space-y-1.5">
      <label
        htmlFor={inputId}
        className="block font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant"
      >
        {label}
      </label>

      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-kt-on-surface-variant" aria-hidden="true">
            {leftIcon}
          </span>
        )}
        <input
          id={inputId}
          type={resolvedType}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
          className={`block w-full rounded-xl border bg-kt-surface-low px-4 py-3 font-kt-body text-sm text-kt-on-surface placeholder:text-kt-on-surface-variant/50 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-kt-primary/40 focus:border-kt-primary ${error ? 'border-kt-error/60 bg-kt-error/5' : 'border-kt-border-bright hover:border-kt-border-bright/80'} ${leftIcon ? 'pl-11' : ''} ${isPassword ? 'pr-11' : ''} ${className}`}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-kt-on-surface-variant transition-colors hover:text-kt-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kt-primary rounded"
            aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          >
            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        )}
      </div>

      {hint && !error && (
        <p id={hintId} className="font-kt-mono text-xs text-kt-on-surface-variant">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="font-kt-mono text-xs text-kt-error">
          {error}
        </p>
      )}
    </div>
  );
}
