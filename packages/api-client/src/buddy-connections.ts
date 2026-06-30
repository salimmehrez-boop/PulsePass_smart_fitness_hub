import { api } from './client';
import type { BuddyConnection } from './types';

export async function getBuddyConnections(): Promise<BuddyConnection[]> {
  const res = (await api.get('/buddy-connections')) as { buddies: BuddyConnection[] } | BuddyConnection[];
  return Array.isArray(res) ? res : res.buddies;
}

export async function sendBuddyRequest(userId: string): Promise<BuddyConnection> {
  return (await api.post('/buddy-connections', { userId })) as BuddyConnection;
}

export async function acceptBuddyRequest(
  connectionId: string,
): Promise<BuddyConnection> {
  return (await api.patch(
    `/buddy-connections/${connectionId}/accept`,
    {},
  )) as BuddyConnection;
}

export async function declineBuddyRequest(connectionId: string): Promise<void> {
  await api.patch(`/buddy-connections/${connectionId}/decline`, {});
}

export async function removeBuddyConnection(
  connectionId: string,
): Promise<void> {
  await api.delete(`/buddy-connections/${connectionId}`);
}

export async function searchBuddies(
  query: string,
): Promise<BuddyConnection['user'][]> {
  return (await api.get(
    `/buddy-connections/search?q=${encodeURIComponent(query)}`,
  )) as BuddyConnection['user'][];
}
