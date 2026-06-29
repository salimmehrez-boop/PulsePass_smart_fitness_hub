import { api } from './client';
import type { BuddySession } from './types';

export async function getBuddySessions(): Promise<BuddySession[]> {
  return (await api.get('/buddy-sessions')) as BuddySession[];
}

export async function openBuddySession(bookingId: string): Promise<void> {
  await api.post('/buddy-sessions', { bookingId });
}

export async function closeBuddySession(bookingId: string): Promise<void> {
  await api.delete(`/buddy-sessions/${bookingId}`);
}

export async function getBuddySessionStatus(
  bookingId: string,
): Promise<{ isOpen: boolean }> {
  return (await api.get(
    `/buddy-sessions/${bookingId}/status`,
  )) as { isOpen: boolean };
}
