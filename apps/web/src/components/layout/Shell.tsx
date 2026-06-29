'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { logout } from '@/lib/auth';
import { useNetworkStatus } from '@/components/OfflineBanner';

interface NavItem { href: string; label: string; icon: string; }

const navItems: NavItem[] = [
  { href: '/home', label: 'Accueil', icon: '🏠' },
  { href: '/explore', label: 'Explorer', icon: '🗺️' },
  { href: '/bookings', label: 'Reservations', icon: '📅' },
  { href: '/wallet', label: 'Portefeuille', icon: '💳' },
  { href: '/badges', label: 'Badges', icon: '🏆' },
  { href: '/messages', label: 'Messages', icon: '💬' },
  { href: '/events', label: 'Evenements', icon: '🎪' },
  { href: '/tournaments', label: 'Tournois', icon: '🏆' },
  { href: '/community', label: 'Communaute', icon: '👥' },
  { href: '/buddy-connections', label: 'Connexions', icon: '🔗' },
  { href: '/profile', label: 'Profil', icon: '👤' },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const online = useNetworkStatus();

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-kt-border bg-kt-surface" aria-label="Navigation principale">
        <div className="flex h-16 items-center gap-3 border-b border-kt-border px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-kt-primary" aria-hidden="true">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none"><path d="M3 10h3l2-6 4 12 2-6h3" stroke="#001428" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
          </div>
          <Link href="/home" className="font-kt-display text-lg font-extrabold text-white tracking-tight" aria-label="PulsePass — Accueil">PulsePass</Link>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="Navigation application">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            return (
              <Link key={item.href} href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-200 hover:bg-kt-surface-high hover:text-kt-on-surface focus-visible:ring-2 focus-visible:ring-kt-primary focus-visible:ring-offset-2 focus-visible:ring-offset-kt-surface ${active ? 'bg-kt-surface-high text-kt-on-surface' : 'text-kt-on-surface-variant'}`}>
                <span className="text-base" aria-hidden="true">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-kt-border p-4">
          {!online && (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-kt-warning/10 px-3 py-2" role="alert">
              <span className="h-2 w-2 rounded-full bg-kt-warning" aria-hidden="true" />
              <span className="font-kt-mono text-xs text-kt-warning">Hors-ligne</span>
            </div>
          )}
          <button onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-xl px-4 py-3 font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant transition-all duration-200 hover:bg-kt-surface-high hover:text-kt-error focus-visible:ring-2 focus-visible:ring-kt-primary"
            aria-label="Se deconnecter">
            <span className="text-base" aria-hidden="true">🚪</span>
            Deconnexion
          </button>
        </div>
      </aside>
      <main className="ml-64 flex-1" id="app-content" tabIndex={-1}>{children}</main>
    </div>
  );
}
