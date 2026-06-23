import type { Event } from '../../../types/events';

interface GeoJsonLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

export interface EventDetail extends Event {
  waitlistCount: number;
  routeGeoJson: GeoJsonLineString | null;
}
