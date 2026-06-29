'use client';

import '@/lib/api';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { getProfile, getWallet, getBookings, getBadges } from '@pulsepass/api-client';
import { useEffect, useState } from 'react';
import type { UserProfile, Wallet, Booking, Badge } from '@pulsepass/api-client';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon apres-midi';
  return 'Bonsoir';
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

  const firstName =
    profile?.firstName ?? profile?.email?.split('@')[0] ?? 'Sportif';
  const nextBooking = bookings
    .filter((b) => b.status === 'CONFIRMED')
    .sort(
      (a, b) =>
        new Date(a.slot.startAt).getTime() -
        new Date(b.slot.startAt).getTime(),
    )[0] ?? null;
  const earnedBadges = badges.filter((b) => b.earned);

  if (loading) {
    return (
      <Shell>
        <PageHeader title="PULSEPASS" subtitle="Chargement..." />
        <div className="flex items-center justify-center p-12">
          <p className="font-kt-mono text-sm text-kt-on-surface-variant">
            Chargement...
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <PageHeader title="PULSEPASS" />

      <div className="space-y-6 p-8">
        <div>
          <h2 className="font-kt-display text-3xl font-bold text-white">
            {greeting()}, {firstName} 👋
          </h2>
          <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">
            {new Date().toLocaleDateString('fr-FR', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <p className="font-kt-display text-3xl font-extrabold text-kt-primary">
              {wallet?.balance ?? '—'}
            </p>
            <p className="mt-1 font-kt-mono text-xs uppercase text-kt-on-surface-variant">
              Credits
            </p>
          </Card>
          <Card>
            <p className="font-kt-display text-3xl font-extrabold text-kt-tertiary">
              {bookings.filter((b) => b.status === 'CHECKED_IN').length}
            </p>
            <p className="mt-1 font-kt-mono text-xs uppercase text-kt-on-surface-variant">
              Seances / sem.
            </p>
          </Card>
          <Card>
            <p className="font-kt-display text-3xl font-extrabold text-kt-warning">
              {earnedBadges.length}
            </p>
            <p className="mt-1 font-kt-mono text-xs uppercase text-kt-on-surface-variant">
              Badges
            </p>
          </Card>
        </div>

        {nextBooking && (
          <div>
            <h3 className="font-kt-display text-lg font-bold text-white">
              Prochaine seance
            </h3>
            <Card className="mt-3">
              <div className="flex items-center justify-between">
                <p className="font-kt-mono text-xs font-semibold uppercase text-kt-primary">
                  {nextBooking.slot.activityType}
                </p>
                <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                  {nextBooking.creditsDeducted} CR
                </p>
              </div>
              <p className="mt-2 font-kt-display text-lg font-bold text-white">
                {nextBooking.slot.facility.name}
              </p>
              <p className="mt-1 font-kt-body text-sm text-kt-on-surface-variant">
                {new Date(nextBooking.slot.startAt).toLocaleDateString(
                  'fr-FR',
                  { weekday: 'long', day: 'numeric', month: 'short' },
                )}{' '}
                a{' '}
                {new Date(nextBooking.slot.startAt).toLocaleTimeString(
                  'fr-FR',
                  { hour: '2-digit', minute: '2-digit' },
                )}
              </p>
              <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">
                {nextBooking.slot.facility.address}
              </p>
            </Card>
          </div>
        )}

        {!nextBooking && (
          <Card>
            <p className="font-kt-body text-sm text-kt-on-surface-variant">
              Aucune seance prevue. Explore les salles partenaires pour
              reserver ton prochain cours.
            </p>
          </Card>
        )}
      </div>
    </Shell>
  );
}
