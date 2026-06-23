export type EventCategory = 'OFFICIAL_COMPETITION' | 'SOCIAL_LEISURE';
export type EventSortBy = 'date' | 'price' | 'popularity';
export type EventLevel = 'BEGINNER' | 'INTERMEDIATE' | 'EXPERT';
export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'FULL' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
export type RegistrationStatus =
  | 'PENDING_DOCUMENTS'
  | 'PENDING_PAYMENT'
  | 'CONFIRMED'
  | 'WAITLISTED'
  | 'CANCELLED';

export type EventActivityType =
  | 'YOGA'
  | 'PADEL'
  | 'SWIMMING'
  | 'CROSSFIT'
  | 'RUNNING'
  | 'PILATES'
  | 'MUSCULATION'
  | 'BOXING'
  | 'DANCE'
  | 'TRIATHLON'
  | 'CYCLING'
  | 'HIKING'
  | 'TENNIS'
  | 'FOOTBALL';

export interface EventOrganizer {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  role: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  category: EventCategory;
  level: EventLevel;
  activityType: EventActivityType;
  startAt: string;
  endAt: string;
  address: string;
  latitude: number;
  longitude: number;
  coverPhotoUrl: string | null;
  capacity: number;
  registeredCount: number;
  placesLeft: number;
  price: number;
  requiresMedical: boolean;
  status: EventStatus;
  createdAt: string;
  organizer: EventOrganizer | null;
}

export interface EventsListResponse {
  items: Event[];
  nextCursor: string | null;
}

export interface EventFilters {
  category?: EventCategory;
  level?: EventLevel;
  activityType?: EventActivityType;
  status?: EventStatus;
  search?: string;
  sortBy?: EventSortBy;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  startFrom?: string;
  startTo?: string;
  maxPrice?: number;
  cursor?: string;
  limit?: number;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  userId: string;
  status: RegistrationStatus;
  bibNumber: string | null;
  waveGroup: string | null;
  createdAt: string;
  event?: Event;
}

// Label helpers
export const CATEGORY_LABELS: Record<EventCategory, string> = {
  OFFICIAL_COMPETITION: 'Compétition Officielle',
  SOCIAL_LEISURE: 'Social & Loisirs',
};

export const LEVEL_LABELS: Record<EventLevel, string> = {
  BEGINNER: 'Débutant',
  INTERMEDIATE: 'Intermédiaire',
  EXPERT: 'Expert',
};

export const ACTIVITY_LABELS: Record<EventActivityType, string> = {
  YOGA: 'Yoga',
  PADEL: 'Padel',
  SWIMMING: 'Natation',
  CROSSFIT: 'CrossFit',
  RUNNING: 'Course',
  PILATES: 'Pilates',
  MUSCULATION: 'Musculation',
  BOXING: 'Boxe',
  DANCE: 'Danse',
  TRIATHLON: 'Triathlon',
  CYCLING: 'Cyclisme',
  HIKING: 'Randonnée',
  TENNIS: 'Tennis',
  FOOTBALL: 'Football',
};
