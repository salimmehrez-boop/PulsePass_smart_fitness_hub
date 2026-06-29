'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { MapView } from '@/components/maps/MapView';
import {
  getFacility,
  getFacilitySlots,
  createBooking,
  type FacilityDetail,
  type TimeSlot,
} from '@pulsepass/api-client';
import '@/lib/api';

const ACTIVITY_LABELS: Record<string, string> = {
  YOGA: 'Yoga', PADEL: 'Padel', SWIMMING: 'Natation', CROSSFIT: 'CrossFit',
  RUNNING: 'Running', PILATES: 'Pilates', MUSCULATION: 'Musculation',
  BOXING: 'Boxe', DANCE: 'Danse',
};

export default function FacilityPage() {
  const params = useParams();
  const id = params.id as string;

  const [facility, setFacility] = useState<FacilityDetail | null>(null);
  const [slots, setSlots] = useState<TimeSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [booking, setBooking] = useState(false);

  useEffect(() => {
    Promise.all([
      getFacility(id).then(setFacility).catch(() => {}),
      getFacilitySlots(id).then(setSlots).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, [id]);

  async function handleBook(slotId: string) {
    setBooking(true);
    setError('');
    try {
      const b = await createBooking({ slotId });
      setBookingId(b.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur de reservation');
    } finally {
      setBooking(false);
    }
  }

  function formatSlot(iso: string) {
    const d = new Date(iso);
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(now.getDate() + 1);
    const day = d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'short' });
    const time = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    return `${day} a ${time}`;
  }

  if (loading) {
    return (
      <Shell>
        <PageHeader title="Chargement..." />
        <div className="flex items-center justify-center p-12">
          <p className="font-kt-mono text-sm text-kt-on-surface-variant">Chargement...</p>
        </div>
      </Shell>
    );
  }

  if (!facility) {
    return (
      <Shell>
        <PageHeader title="Salle introuvable" />
        <div className="p-8"><Card><p className="font-kt-mono text-sm text-kt-on-surface-variant">Salle non trouvee.</p></Card></div>
      </Shell>
    );
  }

  return (
    <Shell>
      <PageHeader
        title={facility.name}
        subtitle={facility.address}
        action={
          <Link href="/explore">
            <Button variant="secondary">Retour</Button>
          </Link>
        }
      />

      <div className="grid gap-8 p-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          {facility.photos.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2">
              {facility.photos.slice(0, 4).map((photo, i) => (
                <div
                  key={i}
                  className="aspect-video rounded-2xl border border-kt-border bg-kt-surface-mid flex items-center justify-center"
                >
                  <span className="font-kt-mono text-xs text-kt-on-surface-variant">Photo {i + 1}</span>
                </div>
              ))}
            </div>
          )}

          {facility.description && (
            <Card>
              <h3 className="font-kt-display text-lg font-bold text-white">A propos</h3>
              <p className="mt-2 font-kt-body text-sm text-kt-on-surface-variant leading-relaxed">
                {facility.description}
              </p>
            </Card>
          )}

          {slots.length > 0 ? (
            <div>
              <h3 className="font-kt-display text-lg font-bold text-white mb-4">
                Creneaux disponibles
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {slots
                  .filter((s) => s.status === 'OPEN')
                  .slice(0, 8)
                  .map((slot) => (
                    <Card key={slot.id} padding="md">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-kt-mono text-xs font-semibold uppercase text-kt-primary">
                          {ACTIVITY_LABELS[slot.activityType] ?? slot.activityType}
                        </span>
                        <span className="font-kt-mono text-xs text-kt-on-surface-variant">
                          {slot.currentBookings}/{slot.capacity}
                        </span>
                      </div>
                      <p className="font-kt-body text-sm text-kt-on-surface">
                        {formatSlot(slot.startAt)}
                      </p>
                      <p className="mt-1 font-kt-body text-xs text-kt-on-surface-variant">
                        {formatSlot(slot.endAt).split(' a ')[1]}
                      </p>
                      <div className="mt-3 flex items-center justify-between">
                        <span className="font-kt-mono text-xs text-kt-tertiary">
                          {slot.creditCost} credits
                        </span>
                        <Button
                          variant="primary"
                          onClick={() => handleBook(slot.id)}
                          disabled={booking}
                        >
                          Reserver
                        </Button>
                      </div>
                    </Card>
                  ))}
              </div>
            </div>
          ) : (
            <Card>
              <p className="font-kt-mono text-sm text-kt-on-surface-variant">
                Aucun creneau disponible pour cette salle.
              </p>
            </Card>
          )}

          {error && (
            <div className="rounded-xl border border-kt-error/30 bg-kt-error/10 px-4 py-3">
              <p className="font-kt-mono text-xs text-kt-error">{error}</p>
            </div>
          )}

          {bookingId && (
            <Card className="border-kt-primary/30 bg-kt-primary/5">
              <p className="font-kt-display text-lg font-bold text-kt-primary">
                Reserve !
              </p>
              <p className="mt-2 font-kt-body text-sm text-kt-on-surface">
                Ta reservation est confirmee.
              </p>
              <div className="mt-4 flex gap-3">
                <Link href={`/bookings/${bookingId}/pass`}>
                  <Button>Voir mon QR</Button>
                </Link>
                <Link href="/bookings">
                  <Button variant="secondary">Mes reservations</Button>
                </Link>
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-6">
          <div className="h-64 overflow-hidden rounded-2xl border border-kt-border">
            <MapView
              facilities={[facility as FacilityDetail & { distanceKm: number | null; rating: number; reviewCount: number }]}
              center={{ lat: facility.latitude, lng: facility.longitude }}
            />
          </div>

          <Card>
            <h3 className="font-kt-display text-lg font-bold text-white">Equipements</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {facility.amenities.map((a) => (
                <Badge key={a}>{a}</Badge>
              ))}
            </div>
          </Card>

          <Card>
            <h3 className="font-kt-display text-lg font-bold text-white">Activites</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {facility.activities.map((a) => (
                <Badge variant="info" key={a}>
                  {ACTIVITY_LABELS[a] ?? a}
                </Badge>
              ))}
            </div>
          </Card>

          {facility.rating > 0 && (
            <Card>
              <h3 className="font-kt-display text-lg font-bold text-white">Note</h3>
              <p className="mt-3 font-kt-display text-3xl font-extrabold text-kt-warning">
                {facility.rating.toFixed(1)}/5
              </p>
              <p className="font-kt-mono text-xs text-kt-on-surface-variant">
                {facility.reviewCount} avis
              </p>
            </Card>
          )}
        </div>
      </div>
    </Shell>
  );
}
