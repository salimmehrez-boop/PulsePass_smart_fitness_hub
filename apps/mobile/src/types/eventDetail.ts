import type { Event } from './events';

interface GeoJsonLineString {
  type: 'LineString';
  coordinates: [number, number][];
}

export interface EventDetail extends Event {
  waitlistCount: number;
  routeGeoJson: GeoJsonLineString | null;
}
