import { api } from './client';
import type { Badge } from './types';

export async function getBadges(): Promise<Badge[]> {
  return (await api.get('/badges')) as Badge[];
}
