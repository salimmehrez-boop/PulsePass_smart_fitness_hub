'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { PageSkeleton } from '@/components/ui/PageSkeleton';
import {
  getBookings,
  cancelBooking,
  type Booking,
} from '@pulsepass/api-client';
import '@/lib/api';
import {
  CalendarCheck, MapPin, Clock, Coins, QrCode, X, CheckCircle2, CalendarDays,
} from 'lucide-react';

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  CONFIRMED: { label: 'Confirmé', variant: 'success' },
  CHECKED_IN: { label: 'Check-in', variant: 'info' },
  PENDING: { label: 'En attente', variant: 'warning' },
  CANCELLED: { label: 'Annulé', variant: 'error' },
  NO_SHOW: { label: 'Absent', variant: 'error' },
};

const ACTIVITY_COLORS: Record<string, string> = {
  YOGA: 'text-kt-data-purple', PADEL: 'text-kt-primary', SWIMMING: 'text-kt-tertiary',
  CROSSFIT: 'text-kt-error', RUNNING: 'text-kt-warning', PILATES: 'text-kt-data-blue',
  MUSCULATION: 'text-kt-success', BOXING: 'text-kt-error', DANCE: 'text-kt-data-purple',
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
}
function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
function capitalize(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refund, setRefund] = useState<{ id: string; credits: number } | null>(null);
  const [cancelling, setCancelling] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try { setBookings(await getBookings()); }
      catch { /* ignore */ }
      finally { setLoading(false); }
    }
    load();
  }, []);

  async function handleCancel(bookingId: string) {
    setCancelling(bookingId);
    try {
      const result = await cancelBooking(bookingId);
      setRefund({ id: bookingId, credits: result.creditsRefunded });
      setBookings(await getBookings());
    } catch { /* ignore */ }
    finally { setCancelling(null); }
  }

  const upcoming = bookings.filter((b) => new Date(b.slot.startAt) > new Date() && b.status === 'CONFIRMED');
  const past = bookings.filter((b) => !(new Date(b.slot.startAt) > new Date() && b.status === 'CONFIRMED'));

  if (loading) {
    return (
      <Shell>
        <PageHeader title="Mes réservations" subtitle="Chargement..." />
        <div className="p-8"><PageSkeleton cards={0} rows={4} /></div>
      </Shell>
    );
  }

  return (
    <Shell>
      <PageHeader
        title="Mes réservations"
        subtitle={`${bookings.length} réservation${bookings.length > 1 ? 's' : ''}`}
      />

      <div className="p-8 space-y-8">
        {/* Refund banner */}
        {refund && (
          <div className="flex items-center gap-3 rounded-2xl border border-kt-success/30 bg-kt-success/10 px-5 py-4">
            <CheckCircle2 size={18} className="shrink-0 text-kt-success" aria-hidden="true" />
            <div>
              <p className="font-kt-display text-sm font-bold text-kt-success">Réservation annulée</p>
              <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                {refund.credits} crédit{refund.credits > 1 ? 's' : ''} remboursé{refund.credits > 1 ? 's' : ''} sur votre portefeuille.
              </p>
            </div>
          </div>
        )}

        {bookings.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Aucune réservation"
            description="Explorez les salles disponibles et réservez votre prochaine séance."
            action={<Link href="/explore"><Button leftIcon={<CalendarCheck size={14} />}>Explorer les salles</Button></Link>}
          />
        ) : (
          <>
            {upcoming.length > 0 && (
              <section>
                <h2 className="mb-4 font-kt-display text-sm font-bold uppercase tracking-widest text-kt-primary">
                  À venir · {upcoming.length}
                </h2>
                <div className="space-y-3">
                  {upcoming.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      onCancel={handleCancel}
                      cancelling={cancelling === booking.id}
                      highlight
                    />
                  ))}
                </div>
              </section>
            )}

            {past.length > 0 && (
              <section>
                <h2 className="mb-4 font-kt-display text-sm font-bold uppercase tracking-widest text-kt-on-surface-variant">
                  Historique · {past.length}
                </h2>
                <div className="space-y-3">
                  {past.map((booking) => (
                    <BookingCard
                      key={booking.id}
                      booking={booking}
                      onCancel={handleCancel}
                      cancelling={cancelling === booking.id}
                    />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </Shell>
  );
}

function BookingCard({
  booking,
  onCancel,
  cancelling,
  highlight,
}: {
  booking: Booking;
  onCancel: (id: string) => void;
  cancelling: boolean;
  highlight?: boolean;
}) {
  const s = STATUS_MAP[booking.status] ?? { label: booking.status, variant: 'default' as const };
  const now = new Date();
  const startAt = new Date(booking.slot.startAt);
  const isUpcoming = startAt > now && booking.status === 'CONFIRMED';
  const activityColor = ACTIVITY_COLORS[booking.slot.activityType] ?? 'text-kt-primary';

  return (
    <Card className={highlight ? 'border-kt-primary/20 bg-kt-surface-mid' : ''}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-4 flex-1 min-w-0">
          {/* Activity icon */}
          <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${highlight ? 'bg-kt-primary/15' : 'bg-kt-surface-highest'}`}>
            <CalendarCheck size={20} className={highlight ? 'text-kt-primary' : 'text-kt-on-surface-variant'} aria-hidden="true" />
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant={s.variant}>{s.label}</Badge>
              <span className={`font-kt-mono text-xs font-bold uppercase ${activityColor}`}>
                {booking.slot.activityType}
              </span>
            </div>
            <h3 className="font-kt-display text-base font-bold text-white truncate">
              {booking.slot.facility.name}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
              <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
                <Clock size={11} aria-hidden="true" />
                <span className="font-kt-mono text-xs">
                  {capitalize(formatDate(booking.slot.startAt))} · {formatTime(booking.slot.startAt)} – {formatTime(booking.slot.endAt)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-kt-on-surface-variant">
                <MapPin size={11} aria-hidden="true" />
                <span className="font-kt-mono text-xs line-clamp-1">{booking.slot.facility.address}</span>
              </div>
            </div>
            {booking.checkedInAt && (
              <div className="mt-1.5 flex items-center gap-1.5 text-kt-success">
                <CheckCircle2 size={11} aria-hidden="true" />
                <span className="font-kt-mono text-xs">
                  Check-in {formatDate(booking.checkedInAt)} à {formatTime(booking.checkedInAt)}
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 sm:flex-col sm:items-end">
          <div className="flex items-center gap-1.5 rounded-lg bg-kt-surface-highest px-2.5 py-1.5">
            <Coins size={12} className="text-kt-warning" aria-hidden="true" />
            <span className="font-kt-mono text-xs font-bold text-kt-warning tabular-nums">
              {booking.creditsDeducted} CR
            </span>
          </div>

          {isUpcoming && (
            <div className="flex gap-2">
              <Link href={`/bookings/${booking.id}/pass`}>
                <Button size="sm" leftIcon={<QrCode size={13} />}>QR Pass</Button>
              </Link>
              <Button
                size="sm"
                variant="ghost"
                leftIcon={<X size={13} />}
                onClick={() => onCancel(booking.id)}
                disabled={cancelling}
              >
                {cancelling ? '...' : 'Annuler'}
              </Button>
            </div>
          )}

          <p className="font-kt-mono text-xs text-kt-on-surface-variant">
            {new Date(booking.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
          </p>
        </div>
      </div>
    </Card>
  );
}
