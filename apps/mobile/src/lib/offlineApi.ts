import {
  getBookings,
  getFacilities,
  type Booking,
  type Facility,
  type FacilityFilters,
} from './auth';
import { useOfflineCacheStore } from '../stores/offline';

export async function syncBookings(): Promise<Booking[]> {
  try {
    const bookings = await getBookings();
    useOfflineCacheStore.getState().setBookings(bookings);
    return bookings;
  } catch {
    const cached = useOfflineCacheStore.getState().bookings;
    if (cached.length > 0) {
      return cached;
    }
    throw new Error('Impossible de charger les réservations.');
  }
}

export async function syncFacilities(filters: FacilityFilters = {}): Promise<Facility[]> {
  try {
    const facilities = await getFacilities(filters);
    useOfflineCacheStore.getState().setFacilities(facilities);
    return facilities;
  } catch {
    const cached = useOfflineCacheStore.getState().facilities;
    if (cached.length > 0) {
      return cached;
    }
    throw new Error('Impossible de charger les salles.');
  }
}
