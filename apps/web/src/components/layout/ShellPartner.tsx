'use client';

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { logout } from '@/lib/auth';
import {
  LayoutDashboard,
  CalendarDays,
  ScanLine,
  Banknote,
  BarChart3,
  Settings,
  Users,
  Building2,
  ShieldAlert,
  Landmark,
  LogOut,
  ArrowLeft,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

interface NavItem { href: string; label: string; icon: LucideIcon }

const partnerNav: NavItem[] = [
  { href: '/partner/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/partner/slots', label: 'Creneaux', icon: CalendarDays },
  { href: '/partner/check-ins', label: 'Check-ins', icon: ScanLine },
  { href: '/partner/payouts', label: 'Versements', icon: Banknote },
  { href: '/partner/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/partner/facilities', label: 'Parametres', icon: Settings },
];

const adminNav: NavItem[] = [
  { href: '/admin/organizations', label: 'Entreprises', icon: Building2 },
  { href: '/admin/settlements', label: 'Règlements', icon: Landmark },
  { href: '/admin/users', label: 'Utilisateurs', icon: Users },
  { href: '/admin/facilities', label: 'Salles', icon: Building2 },
  { href: '/admin/moderation', label: 'Moderation', icon: ShieldAlert },
];

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={`group relative flex items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-200 focus-visible:ring-2 focus-visible:ring-kt-warning focus-visible:ring-offset-2 focus-visible:ring-offset-kt-surface ${
        active
          ? 'bg-kt-surface-high text-white'
          : 'text-kt-on-surface-variant hover:bg-kt-surface-high/60 hover:text-kt-on-surface'
      }`}
    >
      {active && (
        <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-kt-warning shadow-[0_0_8px_rgba(255,187,0,0.6)]" aria-hidden="true" />
      )}
      <Icon
        size={16}
        aria-hidden="true"
        className={`shrink-0 transition-all duration-200 ${
          active ? 'text-kt-warning' : 'text-kt-on-surface-variant group-hover:text-kt-on-surface group-hover:scale-110'
        }`}
      />
      {item.label}
    </Link>
  );
}

export function ShellPartner({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();

  async function handleLogout() {
    await logout();
    router.push('/login');
  }

  return (
    <div className="flex min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-kt-border bg-kt-surface" aria-label="Navigation partenaire">
        {/* Logo */}
        <div className="flex h-16 items-center gap-3 border-b border-kt-border px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-kt-warning shadow-[0_0_12px_rgba(255,187,0,0.4)]">
            <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <path d="M3 10h3l2-6 4 12 2-6h3" stroke="#001428" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <Link href="/partner/dashboard" className="font-kt-display text-base font-extrabold tracking-tight text-white hover:text-kt-warning transition-colors">
            PulsePass <span className="text-kt-warning">Pro</span>
          </Link>
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          {/* Partner section */}
          <div className="px-3">
            <p className="mb-1.5 px-4 font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-warning/70">
              Partenaire
            </p>
            <nav className="space-y-0.5" aria-label="Navigation partenaire">
              {partnerNav.map((item) => (
                <NavLink
                  key={item.href}
                  item={item}
                  active={pathname === item.href || pathname.startsWith(item.href + '/')}
                />
              ))}
            </nav>
          </div>

          {/* Admin section */}
          <div className="mt-6 px-3">
            <div className="mb-1.5 flex items-center gap-2 px-4">
              <div className="h-px flex-1 bg-kt-surface-highest" aria-hidden="true" />
              <p className="font-kt-mono text-[10px] font-bold uppercase tracking-widest text-kt-tertiary/70">
                Admin
              </p>
              <div className="h-px flex-1 bg-kt-surface-highest" aria-hidden="true" />
            </div>
            <nav className="space-y-0.5" aria-label="Navigation admin">
              {adminNav.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + '/');
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`group relative flex items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider transition-all duration-200 focus-visible:ring-2 focus-visible:ring-kt-tertiary ${
                      active
                        ? 'bg-kt-surface-high text-white'
                        : 'text-kt-on-surface-variant hover:bg-kt-surface-high/60 hover:text-kt-on-surface'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-kt-tertiary shadow-[0_0_8px_rgba(162,238,255,0.5)]" aria-hidden="true" />
                    )}
                    <item.icon
                      size={16}
                      aria-hidden="true"
                      className={`shrink-0 transition-all duration-200 ${
                        active ? 'text-kt-tertiary' : 'text-kt-on-surface-variant group-hover:text-kt-on-surface group-hover:scale-110'
                      }`}
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-kt-border p-4 space-y-1">
          <Link
            href="/home"
            className="group flex items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant transition-all duration-200 hover:bg-kt-surface-high hover:text-kt-primary"
          >
            <ArrowLeft size={16} aria-hidden="true" className="shrink-0 transition-transform duration-200 group-hover:-translate-x-0.5" />
            App utilisateur
          </Link>
          <button
            onClick={handleLogout}
            className="group flex w-full items-center gap-3 rounded-xl px-4 py-2.5 font-kt-mono text-xs font-semibold uppercase tracking-wider text-kt-on-surface-variant transition-all duration-200 hover:bg-kt-error/10 hover:text-kt-error focus-visible:ring-2 focus-visible:ring-kt-warning"
            aria-label="Se deconnecter"
          >
            <LogOut size={16} aria-hidden="true" className="shrink-0 transition-all duration-200 group-hover:scale-110" />
            Deconnexion
          </button>
        </div>
      </aside>

      <main className="ml-64 flex-1" id="partner-content" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
