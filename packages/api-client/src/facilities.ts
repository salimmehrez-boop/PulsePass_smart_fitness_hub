import { api } from './client';
import type {
  Facility,
  FacilityDetail,
  FacilityFilters,
  TimeSlot,
  TimeSlotFilters,
} from './types';

function toQuery(filters: FacilityFilters | TimeSlotFilters): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null) {
      params.append(key, String(value));
    }
  }
  return params.toString();
}

export async function getFacilities(
  filters: FacilityFilters = {},
): Promise<Facility[]> {
  return (await api.get(`/facilities?${toQuery(filters)}`)) as Facility[];
}

export async function getFacility(id: string): Promise<FacilityDetail> {
  return (await api.get(`/facilities/${id}`)) as FacilityDetail;
}

export async function getFacilitySlots(
  id: string,
  filters: TimeSlotFilters = {},
): Promise<TimeSlot[]> {
  return (await api.get(
    `/facilities/${id}/slots?${toQuery(filters)}`,
  )) as TimeSlot[];
}

export async function getSlot(
  facilityId: string,
  slotId: string,
): Promise<TimeSlot> {
  return (await api.get(
    `/facilities/${facilityId}/slots/${slotId}`,
  )) as TimeSlot;
}
