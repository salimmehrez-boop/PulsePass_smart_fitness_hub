'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { Shell } from '@/components/layout/Shell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { QrCode } from '@/components/qr/QrCode';
import {
  generateAccessPass,
  getBookings,
  type AccessPass,
} from '@pulsepass/api-client';
import '@/lib/api';

export default function BookingPassPage() {
  const params = useParams();
  const bookingId = params.id as string;

  const [accessPass, setAccessPass] = useState<AccessPass | null>(null);
  const [facilityName, setFacilityName] = useState('');
  const [expiry, setExpiry] = useState(15);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBookings()
      .then((bookings) => {
        const b = bookings.find((x) => x.id === bookingId);
        if (b) setFacilityName(b.slot.facility.name);
      })
      .catch(() => {});
  }, [bookingId]);

  useEffect(() => {
    let cancelled = false;

    async function refresh() {
      try {
        const pass = await generateAccessPass(bookingId);
        if (!cancelled) {
          setAccessPass(pass);
          setExpiry(15);
        }
      } catch {
        // ignore
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    refresh();
    const interval = setInterval(refresh, 15000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [bookingId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setExpiry((prev) => (prev > 0 ? prev - 1 : 15));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Shell>
      <PageHeader title="Pass d'acces" subtitle={facilityName} />

      <div className="flex flex-col items-center p-12">
        {loading ? (
          <Card>
            <p className="font-kt-mono text-sm text-kt-on-surface-variant">
              Chargement...
            </p>
          </Card>
        ) : accessPass ? (
          <div className="text-center">
            <QrCode value={accessPass.payload} size={280} />
            <p className="mt-6 font-kt-display text-xl font-bold text-white">
              Rafraichissement dans <span className="text-kt-primary">{expiry}s</span>
            </p>
            <p className="mt-2 font-kt-mono text-xs text-kt-on-surface-variant">
              Presente ce QR code a l&apos;entree de la salle.
            </p>
          </div>
        ) : (
          <Card>
            <p className="font-kt-mono text-sm text-kt-error">
              Impossible de generer le QR code.
            </p>
          </Card>
        )}
      </div>
    </Shell>
  );
}
