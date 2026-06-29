import { api } from './client';
import type {
  PartnerDashboard,
  PartnerSlot,
  PartnerSlotInput,
  PartnerSlotUpdateInput,
  PartnerCheckIn,
  PartnerPayout,
  PartnerFacility,
  PartnerFacilityUpdateInput,
  PartnerAnalytics,
} from './types';

export async function getPartnerDashboard(): Promise<PartnerDashboard> {
  return (await api.get('/partner/dashboard')) as PartnerDashboard;
}

export async function getPartnerSlots(
  facilityId?: string,
): Promise<PartnerSlot[]> {
  const params = facilityId ? `?facilityId=${facilityId}` : '';
  return (await api.get(`/partner/slots${params}`)) as PartnerSlot[];
}

export async function createPartnerSlot(
  input: PartnerSlotInput,
): Promise<PartnerSlot> {
  return (await api.post('/partner/slots', input)) as PartnerSlot;
}

export async function updatePartnerSlot(
  slotId: string,
  input: PartnerSlotUpdateInput,
): Promise<PartnerSlot> {
  return (await api.patch(
    `/partner/slots/${slotId}`,
    input,
  )) as PartnerSlot;
}

export async function cancelPartnerSlot(slotId: string): Promise<void> {
  await api.delete(`/partner/slots/${slotId}`);
}

export async function getPartnerCheckIns(
  facilityId?: string,
): Promise<PartnerCheckIn[]> {
  const params = facilityId ? `?facilityId=${facilityId}` : '';
  return (await api.get(`/partner/check-ins${params}`)) as PartnerCheckIn[];
}

export async function getPartnerPayouts(): Promise<PartnerPayout[]> {
  return (await api.get('/partner/payouts')) as PartnerPayout[];
}

export async function getPartnerAnalytics(
  days = 30,
): Promise<PartnerAnalytics> {
  return (await api.get(
    `/partner/analytics?days=${days}`,
  )) as PartnerAnalytics;
}

export async function exportPartnerPayoutsCsv(): Promise<string> {
  return (await api.get('/partner/payouts/export')) as string;
}

export async function getPartnerFacilities(): Promise<PartnerFacility[]> {
  return (await api.get('/partner/facilities')) as PartnerFacility[];
}

export async function updatePartnerFacility(
  facilityId: string,
  input: PartnerFacilityUpdateInput,
): Promise<PartnerFacility> {
  return (await api.patch(
    `/partner/facilities/${facilityId}`,
    input,
  )) as PartnerFacility;
}

export async function sendPartnerPush(input: {
  facilityId?: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<{ sent: number }> {
  return (await api.post('/partner/push', input)) as { sent: number };
}
