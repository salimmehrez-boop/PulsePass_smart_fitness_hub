'use client';

import '@/lib/api';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { getProfile, getWallet, getBookings, getBadges } from '@pulsepass/api-client';
import { useEffect, useState } from 'react';
import type { UserProfile, Wallet, Booking, Badge } from '@pulsepass/api-client';
import { Coins, Dumbbell, Trophy, CalendarCheck, MapPin, ArrowRight } from 'lucide-react';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon apres-midi';
  return 'Bonsoir';
}

function StatCard({
  value,
  label,
  icon: Icon,
  color,
  glow,
}: {
  value: string | number;
  label: string;
  icon: React.ElementType;
  color: string;
  glow: string;
}) {
  return (
    <Card className="relative overflow-hidden group">
      <div className={`absolute -top-4 -right-4 h-20 w-20 rounded-full blur-2xl opacity-20 transition-opacity duration-300 group-hover:opacity-30 ${glow}`} aria-hidden="true" />
      <div className={`mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}>
        <Icon size={20} aria-hidden="true" />
      </div>
      <p className="font-kt-display text-3xl font-extrabold text-white tabular-nums">
        {value}
      </p>
      <p className="mt-1 font-kt-mono text-xs uppercase tracking-wider text-kt-on-surface-variant">
        {label}
      </p>
    </Card>
  );
}

export default function HomePage() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      getProfile().then(setProfile).catch(() => {}),
      getWallet().then(setWallet).catch(() => {}),
      getBookings().then(setBookings).catch(() => {}),
      getBadges().then(setBadges).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const firstName = profile?.firstName ?? profile?.email?.split('@')[0] ?? 'Sportif';
  const nextBooking = bookings
    .filter((b) => b.status === 'CONFIRMED')
    .sort((a, b) => new Date(a.slot.startAt).getTime() - new Date(b.slot.startAt).getTime())[0] ?? null;
  const earnedBadges = badges.filter((b) => b.earned);
  const weekSessions = bookings.filter((b) => b.status === 'CHECKED_IN').length;

  if (loading) {
    return (
      <Shell>
        <PageHeader title="PULSEPASS" subtitle="Chargement..." />
        <div className="flex items-center justify-center p-16">
          <div className="flex flex-col items-center gap-3">
            <div className="h-8 w-8 rounded-full border-2 border-kt-primary border-t-transparent animate-spin" aria-hidden="true" />
            <p className="font-kt-mono text-xs text-kt-on-surface-variant">Chargement...</p>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <PageHeader title="PULSEPASS" />

      <div className="space-y-8 p-8">
        {/* Greeting */}
        <div>
          <h2 className="font-kt-display text-3xl font-bold text-white">
            {greeting()}, <span className="text-kt-primary">{firstName}</span> 👋
          </h2>
          <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">
            {new Date().toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            value={wallet?.balance ?? '—'}
            label="Credits"
            icon={Coins}
            color="bg-kt-primary/15 text-kt-primary"
            glow="bg-kt-primary"
          />
          <StatCard
            value={weekSessions}
            label="Seances / sem."
            icon={Dumbbell}
            color="bg-kt-tertiary/15 text-kt-tertiary"
            glow="bg-kt-tertiary"
          />
          <StatCard
            value={earnedBadges.length}
            label="Badges"
            icon={Trophy}
            color="bg-kt-warning/15 text-kt-warning"
            glow="bg-kt-warning"
          />
        </div>

        {/* Next booking */}
        {nextBooking ? (
          <div>
            <h3 className="mb-3 font-kt-display text-lg font-bold text-white">
              Prochaine seance
            </h3>
            <Card className="group cursor-default">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <CalendarCheck size={14} className="text-kt-primary shrink-0" aria-hidden="true" />
                    <p className="font-kt-mono text-xs font-semibold uppercase text-kt-primary">
                      {nextBooking.slot.activityType}
                    </p>
                  </div>
                  <p className="font-kt-display text-xl font-bold text-white truncate">
                    {nextBooking.slot.facility.name}
                  </p>
                  <p className="mt-1 font-kt-body text-sm text-kt-on-surface-variant">
                    {new Date(nextBooking.slot.startAt).toLocaleDateString('fr-FR', {
                      weekday: 'long',
                      day: 'numeric',
                      month: 'short',
                    })}{' '}
                    à{' '}
                    {new Date(nextBooking.slot.startAt).toLocaleTimeString('fr-FR', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                  <div className="mt-2 flex items-center gap-1.5">
                    <MapPin size={12} className="text-kt-on-surface-variant shrink-0" aria-hidden="true" />
                    <p className="font-kt-mono text-xs text-kt-on-surface-variant truncate">
                      {nextBooking.slot.facility.address}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="inline-flex items-center rounded-full bg-kt-primary/15 px-3 py-1 font-kt-mono text-xs font-bold text-kt-primary">
                    {nextBooking.creditsDeducted} CR
                  </span>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <Card>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-kt-display text-base font-bold text-white">Aucune seance prevue</p>
                <p className="mt-1 font-kt-body text-sm text-kt-on-surface-variant">
                  Explore les salles partenaires pour reserver ton prochain cours.
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                rightIcon={<ArrowRight size={14} />}
                onClick={() => window.location.href = '/explore'}
              >
                Explorer
              </Button>
            </div>
          </Card>
        )}
      </div>
    </Shell>
  );
}
