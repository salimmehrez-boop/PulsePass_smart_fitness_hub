import { api } from './client';
import type { ReportReason } from './types';

export async function blockUser(userId: string): Promise<void> {
  await api.post(`/users/${userId}/block`);
}

export async function unblockUser(userId: string): Promise<void> {
  await api.delete(`/users/${userId}/block`);
}

export async function reportUser(
  userId: string,
  reason: ReportReason,
  details?: string,
): Promise<void> {
  await api.post(`/users/${userId}/report`, { reason, details });
}
