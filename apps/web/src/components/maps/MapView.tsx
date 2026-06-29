'use client';

import { useEffect, useRef } from 'react';
import { Card } from '@/components/ui/Card';
import type { Facility } from '@pulsepass/api-client';

interface MapViewProps {
  facilities: Facility[];
  onSelect?: (facility: Facility) => void;
  center?: { lat: number; lng: number };
}

export function MapView({
  facilities,
  onSelect,
  center = { lat: 48.8566, lng: 2.3522 },
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<unknown>(null);

  useEffect(() => {
    let L: typeof import('leaflet');
    import('leaflet').then((mod) => {
      L = mod.default ?? mod;
      if (!mapRef.current || mapInstanceRef.current) return;

      const map = L.map(mapRef.current).setView(
        [center.lat, center.lng],
        12,
      );

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      const markers = facilities
        .filter((f) => f.latitude && f.longitude)
        .map((f) => {
          const m = L.marker([f.latitude, f.longitude])
            .addTo(map)
            .bindPopup(
              `<strong>${f.name}</strong><br/>${f.activities.slice(0, 3).join(', ')}`,
            );
          m.on('click', () => onSelect?.(f));
          return { marker: m, facility: f };
        });

      mapInstanceRef.current = { map, markers };

      setTimeout(() => map.invalidateSize(), 100);
    });

    return () => {
      if (mapInstanceRef.current) {
        const { map } = mapInstanceRef.current as { map: { remove: () => void } };
        map.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [facilities, center, onSelect]);

  return (
    <div className="h-full w-full">
      <div ref={mapRef} className="h-full w-full rounded-2xl" />
      {facilities.length === 0 && (
        <div className="flex h-full items-center justify-center">
          <Card>
            <p className="font-kt-mono text-sm text-kt-on-surface-variant">
              Aucune salle trouvee
            </p>
          </Card>
        </div>
      )}
    </div>
  );
}
