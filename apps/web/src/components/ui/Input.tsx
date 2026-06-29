import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export function Input({
  label,
  error,
  id,
  className = '',
  ...props
}: InputProps) {
  const inputId = id ?? label.toLowerCase().replace(/\s+/g, '-');
  return (
    <div className="space-y-2 w-full">
      <label
        htmlFor={inputId}
        className="block font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant"
      >
        {label}
      </label>
      <input
        id={inputId}
        className={`block w-full rounded-xl border bg-kt-surface px-4 py-3 font-kt-body text-sm text-kt-on-surface placeholder:text-kt-on-surface-variant transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-kt-primary/50 focus:border-kt-primary ${error ? 'border-kt-error' : 'border-kt-border-bright'} ${className}`}
        {...props}
      />
      {error && (
        <p className="font-kt-mono text-xs text-kt-error">{error}</p>
      )}
    </div>
  );
}
