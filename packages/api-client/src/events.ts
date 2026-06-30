import { api } from './client';

export type EventCategory = 'OFFICIAL_COMPETITION' | 'SOCIAL_LEISURE';
export type EventLevel = 'BEGINNER' | 'INTERMEDIATE' | 'EXPERT';
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'FULL' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
export type RegistrationStatus = 'PENDING_DOCUMENTS' | 'PENDING_PAYMENT' | 'CONFIRMED' | 'WAITLISTED' | 'CANCELLED';

export interface EventItem {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  level: EventLevel;
  activityType: string;
  status: EventStatus;
  startAt: string;
  endAt: string;
  address: string;
  latitude: number;
  longitude: number;
  capacity: number;
  currentRegistrations: number;
  price: number;
  requiresMedical: boolean;
  coverPhotoUrl: string | null;
  routeGeoJson: unknown;
  distanceKm?: number;
  createdAt: string;
}

export interface EventFilters {
  category?: EventCategory;
  level?: EventLevel;
  activityType?: string;
  status?: EventStatus;
  search?: string;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  startFrom?: string;
  startTo?: string;
  maxPrice?: number;
  sortBy?: 'date' | 'price' | 'popularity';
  limit?: number;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  status: RegistrationStatus;
  bibNumber: string | null;
  waveGroup: string | null;
  formAnswers: Record<string, unknown>;
  createdAt: string;
}

export interface WallPost {
  id: string;
  content: string;
  photoUrls: string[];
  likeCount: number;
  liked: boolean;
  author: { id: string; firstName: string | null; lastName: string | null };
  replies: WallReply[];
  createdAt: string;
}

export interface WallReply {
  id: string;
  content: string;
  author: { id: string; firstName: string | null; lastName: string | null };
  createdAt: string;
}

export interface CarpoolOffer {
  id: string;
  departureCity: string;
  departureAt: string;
  seats: number;
  seatsTaken: number;
  acceptsBike: boolean;
  driver: { id: string; firstName: string | null; lastName: string | null };
}

export interface TrainingPack {
  id: string;
  eventId: string;
  title: string;
  sessionsTotal: number;
  sessionsCompleted: number;
  sessions: TrainingPackSession[];
}

export interface TrainingPackSession {
  id: string;
  title: string;
  scheduledAt: string;
  completed: boolean;
}

// Events
export async function getEvents(filters: EventFilters = {}): Promise<EventItem[]> {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) {
    if (v !== undefined && v !== null && v !== '') p.append(k, String(v));
  }
  const res = (await api.get(`/events?${p.toString()}`)) as { items: EventItem[] } | EventItem[];
  return Array.isArray(res) ? res : res.items;
}

export async function getEvent(id: string): Promise<EventItem> {
  return api.get(`/events/${id}`) as Promise<EventItem>;
}

export async function createEvent(input: Record<string, unknown>): Promise<EventItem> {
  return api.post('/events', input) as Promise<EventItem>;
}

export async function updateEvent(id: string, input: Record<string, unknown>): Promise<EventItem> {
  return api.patch(`/events/${id}`, input) as Promise<EventItem>;
}

export async function deleteEvent(id: string): Promise<void> {
  await api.delete(`/events/${id}`);
}

// Registrations
export async function getMyRegistrations(): Promise<EventRegistration[]> {
  return api.get('/events/me/registrations') as Promise<EventRegistration[]>;
}

export async function registerForEvent(eventId: string, formAnswers?: Record<string, unknown>): Promise<EventRegistration> {
  return api.post(`/events/${eventId}/register`, { formAnswers }) as Promise<EventRegistration>;
}

export async function getMyRegistration(eventId: string): Promise<EventRegistration | null> {
  return api.get(`/events/${eventId}/my-registration`) as Promise<EventRegistration | null>;
}

export async function cancelRegistration(eventId: string, regId: string): Promise<void> {
  await api.delete(`/events/${eventId}/registrations/${regId}`);
}

export async function confirmPayment(eventId: string, regId: string, cmiOrderId: string): Promise<void> {
  await api.post(`/events/${eventId}/registrations/${regId}/confirm-payment`, { cmiOrderId });
}

// Wall
export async function getWallPosts(eventId: string, params: { limit?: number; sortBy?: string } = {}): Promise<WallPost[]> {
  const p = new URLSearchParams();
  if (params.limit) p.append('limit', String(params.limit));
  if (params.sortBy) p.append('sortBy', params.sortBy);
  return api.get(`/events/${eventId}/wall?${p}`) as Promise<WallPost[]>;
}

export async function createWallPost(eventId: string, content: string, photoUrls?: string[]): Promise<WallPost> {
  return api.post(`/events/${eventId}/wall`, { content, photoUrls }) as Promise<WallPost>;
}

export async function likeWallPost(eventId: string, postId: string): Promise<void> {
  await api.post(`/events/${eventId}/wall/${postId}/like`);
}

export async function deleteWallPost(eventId: string, postId: string): Promise<void> {
  await api.delete(`/events/${eventId}/wall/${postId}`);
}

export async function createWallReply(eventId: string, postId: string, content: string): Promise<WallReply> {
  return api.post(`/events/${eventId}/wall/${postId}/replies`, { content }) as Promise<WallReply>;
}

// Carpool
export async function getCarpoolOffers(eventId: string, params: Record<string, unknown> = {}): Promise<CarpoolOffer[]> {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) { if (v != null && v !== '') p.append(k, String(v)); }
  return api.get(`/events/${eventId}/carpool?${p}`) as Promise<CarpoolOffer[]>;
}

export async function createCarpoolOffer(eventId: string, input: Record<string, unknown>): Promise<CarpoolOffer> {
  return api.post(`/events/${eventId}/carpool`, input) as Promise<CarpoolOffer>;
}

export async function deleteCarpoolOffer(eventId: string, offerId: string): Promise<void> {
  await api.delete(`/events/${eventId}/carpool/${offerId}`);
}

export async function contactDriver(eventId: string, offerId: string, message: string): Promise<void> {
  await api.post(`/events/${eventId}/carpool/${offerId}/contact`, { message });
}

// Training Pack
export async function getTrainingPack(eventId: string): Promise<TrainingPack> {
  return api.get(`/events/${eventId}/training-pack`) as Promise<TrainingPack>;
}

export async function subscribeTrainingPack(eventId: string): Promise<void> {
  await api.post(`/events/${eventId}/training-pack/subscribe`);
}

export async function completeTrainingSession(eventId: string, sessionId: string): Promise<void> {
  await api.post(`/events/${eventId}/training-pack/sessions/${sessionId}/complete`);
}
