'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import {
  getBookings,
  cancelBooking,
  type Booking,
} from '@pulsepass/api-client';
import '@/lib/api';

const STATUS_MAP: Record<string, { label: string; variant: 'success' | 'warning' | 'error' | 'info' | 'default' }> = {
  CONFIRMED: { label: 'Confirme', variant: 'success' },
  CHECKED_IN: { label: 'Check-in', variant: 'info' },
  PENDING: { label: 'En attente', variant: 'warning' },
  CANCELLED: { label: 'Annule', variant: 'error' },
  NO_SHOW: { label: 'Absent', variant: 'error' },
};

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [refund, setRefund] = useState<{ id: string; credits: number } | null>(null);

  useEffect(() => {
    async function fetch() {
      setLoading(true);
      try {
        setBookings(await getBookings());
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  async function handleCancel(bookingId: string) {
    try {
      const result = await cancelBooking(bookingId);
      setRefund({ id: bookingId, credits: result.creditsRefunded });
      const data = await getBookings();
      setBookings(data);
    } catch {
      // ignore
    }
  }

  function formatDate(iso: string) {
    return new Date(iso).toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
    });
  }

  function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  return (
    <Shell>
      <PageHeader
        title="Mes reservations"
        subtitle={`${bookings.length} reservation${bookings.length > 1 ? 's' : ''}`}
      />

      <div className="p-8">
        {refund && (
          <Card className="mb-6 border-kt-success/30 bg-kt-success/10">
            <p className="font-kt-display text-sm font-bold text-kt-success">
              Reservation annulee
            </p>
            <p className="mt-1 font-kt-body text-sm text-kt-on-surface">
              {refund.credits} credits rembourses sur votre portefeuille.
            </p>
          </Card>
        )}

        {loading ? (
          <Card>
            <p className="font-kt-mono text-sm text-kt-on-surface-variant">
              Chargement...
            </p>
          </Card>
        ) : bookings.length === 0 ? (
          <Card>
            <p className="text-center font-kt-mono text-sm text-kt-on-surface-variant">
              Aucune reservation.
            </p>
            <div className="mt-4 text-center">
              <Link href="/explore">
                <Button>Explorer les salles</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => {
              const s = STATUS_MAP[booking.status] ?? {
                label: booking.status,
                variant: 'default' as const,
              };
              const now = new Date();
              const startAt = new Date(booking.slot.startAt);
              const isUpcoming = startAt > now && booking.status === 'CONFIRMED';

              return (
                <Card key={booking.id}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <Badge variant={s.variant}>{s.label}</Badge>
                        <span className="font-kt-mono text-xs text-kt-on-surface-variant">
                          {booking.creditsDeducted} CR
                        </span>
                      </div>
                      <h3 className="mt-2 font-kt-display text-lg font-bold text-white">
                        {booking.slot.facility.name}
                      </h3>
                      <p className="mt-1 font-kt-mono text-xs text-kt-primary">
                        {booking.slot.activityType}
                      </p>
                      <p className="mt-1 font-kt-body text-sm text-kt-on-surface-variant">
                        {formatDate(booking.slot.startAt)} - {formatTime(booking.slot.startAt)} a {formatTime(booking.slot.endAt)}
                      </p>
                      <p className="mt-1 font-kt-mono text-xs text-kt-on-surface-variant">
                        {booking.slot.facility.address}
                      </p>
                      {booking.checkedInAt && (
                        <p className="mt-1 font-kt-mono text-xs text-kt-success">
                          Check-in le {formatDate(booking.checkedInAt)} a {formatTime(booking.checkedInAt)}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-2 sm:items-end">
                      {isUpcoming && (
                        <Link href={`/bookings/${booking.id}/pass`}>
                          <Button>QR Code</Button>
                        </Link>
                      )}
                      {isUpcoming && (
                        <Button
                          variant="ghost"
                          onClick={() => handleCancel(booking.id)}
                        >
                          Annuler
                        </Button>
                      )}
                      <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                        Reserve le {formatDate(booking.createdAt)}
                      </p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </Shell>
  );
}
