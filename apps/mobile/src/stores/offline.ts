import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import * as SecureStore from 'expo-secure-store';
import type { Booking } from '../lib/auth';
import type { Facility } from '../lib/auth';

interface OfflineCacheState {
  facilities: Facility[];
  bookings: Booking[];
  lastFacilitiesSync: string | null;
  lastBookingsSync: string | null;
  setFacilities: (facilities: Facility[]) => void;
  setBookings: (bookings: Booking[]) => void;
}

const secureStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return SecureStore.getItemAsync(name);
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await SecureStore.setItemAsync(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await SecureStore.deleteItemAsync(name);
  },
};

export const useOfflineCacheStore = create<OfflineCacheState>()(
  persist(
    set => ({
      facilities: [],
      bookings: [],
      lastFacilitiesSync: null,
      lastBookingsSync: null,
      setFacilities: facilities =>
        set({ facilities, lastFacilitiesSync: new Date().toISOString() }),
      setBookings: bookings => set({ bookings, lastBookingsSync: new Date().toISOString() }),
    }),
    {
      name: 'pulsepass-offline-cache',
      storage: createJSONStorage(() => secureStorage),
    }
  )
);
