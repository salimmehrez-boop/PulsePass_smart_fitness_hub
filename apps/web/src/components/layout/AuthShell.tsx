import Link from 'next/link';

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* Animated ambient blobs */}
      <div
        className="pointer-events-none absolute -top-40 left-1/4 h-96 w-96 rounded-full blur-[120px] opacity-20 animate-pulse"
        style={{ background: 'radial-gradient(circle, #c3f400 0%, transparent 70%)' }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-40 right-1/4 h-80 w-80 rounded-full blur-[100px] opacity-10"
        style={{
          background: 'radial-gradient(circle, #a2eeff 0%, transparent 70%)',
          animation: 'pulse 4s ease-in-out 1s infinite',
        }}
        aria-hidden="true"
      />

      {/* Subtle grid overlay */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(195,244,0,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(195,244,0,0.5) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }}
        aria-hidden="true"
      />

      {/* Logo */}
      <div className="relative mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-kt-primary shadow-[0_0_20px_rgba(195,244,0,0.5)]">
          <svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path d="M3 10h3l2-6 4 12 2-6h3" stroke="#001428" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <Link href="/" className="font-kt-display text-xl font-extrabold tracking-tight text-white hover:text-kt-primary transition-colors">
          PulsePass
        </Link>
      </div>

      <div className="relative w-full max-w-md">{children}</div>
    </div>
  );
}
