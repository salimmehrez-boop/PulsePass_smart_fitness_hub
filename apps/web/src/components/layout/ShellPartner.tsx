'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { logout } from '@/lib/auth';

interface NavItem {
  href: string;
  label: string;
  icon: string;
}

const partnerNav: NavItem[] = [
  { href: '/partner/dashboard', label: 'Dashboard', icon: '📊' },
  { href: '/partner/slots', label: 'Creneaux', icon: '📅' },
  { href: '/partner/check-ins', label: 'Check-ins', icon: '✅' },
  { href: '/partner/payouts', label: 'Versements', icon: '💶' },
  { href: '/partner/analytics', label: 'Analytics', icon: '📈' },
  { href: '/partner/facilities', label: 'Parametres', icon: '⚙️' },
];

const adminNav: NavItem[] = [
  { href: '/admin/users', label: 'Utilisateurs', icon: '👥' },
  { href: '/admin/facilities', label: 'Salles', icon: '🏢' },
  { href: '/admin/moderation', label: 'Moderation', icon: '🛡️' },
];

export function ShellPartner({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-kt-border bg-kt-surface">
        <div className="flex h-16 items-center gap-3 border-b border-kt-border px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-kt-warning">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none">
              <path d="M3 10h3l2-6 4 12 2-6h3" stroke="#001428" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <Link href="/partner/dashboard" className="font-kt-display text-lg font-extrabold text-white tracking-tight">
            PulsePass <span className="text-kt-warning">Partner</span>
          </Link>
        </div>

        <div className="px-4 pt-4">
          <p className="px-3 pb-2 font-kt-mono text-xs text-kt-warning uppercase tracking-wider">Partenaire</p>
          <nav className="space-y-1">
            {partnerNav.map((item) => (
              <Link key={item.href} href={item.href}
                className="flex items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant transition-colors hover:bg-kt-surface-high hover:text-kt-on-surface">
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-4 px-4">
          <p className="px-3 pb-2 font-kt-mono text-xs text-kt-tertiary uppercase tracking-wider">Administration</p>
          <nav className="space-y-1">
            {adminNav.map((item) => (
              <Link key={item.href} href={item.href}
                className="flex items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant transition-colors hover:bg-kt-surface-high hover:text-kt-on-surface">
                <span className="text-base">{item.icon}</span>
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="mt-auto border-t border-kt-border p-4">
          <div className="mb-3 flex items-center gap-3 px-3">
            <Link href="/home" className="font-kt-mono text-xs text-kt-on-surface-variant hover:text-kt-primary">
              ← App utilisateur
            </Link>
          </div>
          <button onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant transition-colors hover:bg-kt-surface-high hover:text-kt-error">
            <span className="text-base">🚪</span> Deconnexion
          </button>
        </div>
      </aside>
      <main className="ml-64 flex-1">{children}</main>
    </div>
  );
}
