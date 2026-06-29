import Link from 'next/link';

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="mb-8 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-kt-primary">
          <svg
            width="22"
            height="22"
            viewBox="0 0 20 20"
            fill="none"
          >
            <path
              d="M3 10h3l2-6 4 12 2-6h3"
              stroke="#001428"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <Link
          href="/"
          className="font-kt-display text-xl font-extrabold text-white tracking-tight"
        >
          PulsePass
        </Link>
      </div>
      <div className="w-full max-w-md">{children}</div>
    </div>
  );
}
