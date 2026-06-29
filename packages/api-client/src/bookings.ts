import { api } from './client';
import type { Booking, BookingInput, AccessPass } from './types';

export async function createBooking(input: BookingInput): Promise<Booking> {
  return (await api.post('/bookings', input)) as Booking;
}

export async function getBookings(): Promise<Booking[]> {
  return (await api.get('/bookings')) as Booking[];
}

export async function cancelBooking(
  bookingId: string,
): Promise<{ creditsRefunded: number }> {
  return (await api.patch(
    `/bookings/${bookingId}/cancel`,
    {},
  )) as { creditsRefunded: number };
}

export async function generateAccessPass(
  bookingId: string,
): Promise<AccessPass> {
  return (await api.get(`/bookings/${bookingId}/pass`)) as AccessPass;
}
