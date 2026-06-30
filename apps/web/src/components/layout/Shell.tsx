'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { logout } from '@/lib/auth';
import { useNetworkStatus } from '@/components/OfflineBanner';
import {
  House,
  Map,
  CalendarCheck,
  Wallet,
  Trophy,
  MessageSquare,
  Zap,
  Swords,
  Users,
  Link2,
  UserCircle,
  LogOut,
  WifiOff,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

const navItems: NavItem[] = [
  { href: '/home', label: 'Accueil', icon: House },
  { href: '/explore', label: 'Explorer', icon: Map },
  { href: '/bookings', label: 'Reservations', icon: CalendarCheck },
  { href: '/wallet', label: 'Portefeuille', icon: Wallet },
  { href: '/badges', label: 'Badges', icon: Trophy },
  { href: '/messages', label: 'Messages', icon: MessageSquare },
  { href: '/events', label: 'Evenements', icon: Zap },
  { href: '/tournaments', label: 'Tournois', icon: Swords },
  { href: '/community', label: 'Communaute', icon: Users },
  { href: '/buddy-connections', label: 'Connexions', icon: Link2 },
  { href: '/profile', label: 'Profil', icon: UserCircle },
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
      <aside
        className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-kt-border bg-kt-surface"
        aria-label="Navigation principale"
      >
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b border-kt-border px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-kt-primary shadow-[0_0_12px_rgba(195,244,0,0.4)]">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M3 10h3l2-6 4 12 2-6h3" stroke="#001428" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <Link
            href="/home"
            className="font-kt-display text-lg font-extrabold tracking-tight text-white transition-colors hover:text-kt-primary"
            aria-label="PulsePass — Accueil"
          >
            PulsePass
          </Link>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Navigation application">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + '/');
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-200 focus-visible:ring-2 focus-visible:ring-kt-primary focus-visible:ring-offset-2 focus-visible:ring-offset-kt-surface ${
                  active
                    ? 'bg-kt-surface-high text-white'
                    : 'text-kt-on-surface-variant hover:bg-kt-surface-high/60 hover:text-kt-on-surface'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-kt-primary shadow-[0_0_8px_rgba(195,244,0,0.6)]" aria-hidden="true" />
                )}
                <Icon
                  size={16}
                  aria-hidden="true"
                  className={`shrink-0 transition-all duration-200 ${
                    active ? 'text-kt-primary' : 'text-kt-on-surface-variant group-hover:text-kt-on-surface group-hover:scale-110'
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-kt-border p-4">
          {!online && (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-kt-warning/10 px-3 py-2" role="alert">
              <WifiOff size={12} className="text-kt-warning shrink-0" aria-hidden="true" />
              <span className="font-kt-mono text-xs text-kt-warning">Hors-ligne</span>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="group flex w-full items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant transition-all duration-200 hover:bg-kt-error/10 hover:text-kt-error focus-visible:ring-2 focus-visible:ring-kt-primary"
            aria-label="Se deconnecter"
          >
            <LogOut size={16} aria-hidden="true" className="shrink-0 transition-all duration-200 group-hover:scale-110" />
            Deconnexion
          </button>
        </div>
      </aside>

      <main className="ml-64 flex-1" id="app-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
