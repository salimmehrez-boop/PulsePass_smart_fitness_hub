export type FitnessGoal = 'WEIGHT_LOSS' | 'MUSCLE_GAIN' | 'ENDURANCE' | 'FLEXIBILITY' | 'WELLNESS';

export type ActivityType =
  | 'YOGA'
  | 'PADEL'
  | 'SWIMMING'
  | 'CROSSFIT'
  | 'RUNNING'
  | 'PILATES'
  | 'MUSCULATION'
  | 'BOXING'
  | 'DANCE';

export type FitnessLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ATHLETE';

export type Frequency = 'DAILY' | 'THREE_WEEK' | 'TWO_WEEK' | 'WEEKLY' | 'OCCASIONAL';

export type FacilityActivityType = ActivityType;

// ─── Auth ────────────────────────────────────────────────────────────────

export interface RegisterInput {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
  invitationToken: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface VerificationResponse {
  success: boolean;
  message: string;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

// ─── Fitness ─────────────────────────────────────────────────────────────

export interface FitnessProfile {
  goals: FitnessGoal[];
  activities: ActivityType[];
  level: FitnessLevel;
  frequency: Frequency;
  injuries: string[];
}

export type FitnessProfileInput = Partial<FitnessProfile>;

// ─── Wallet ──────────────────────────────────────────────────────────────

export interface Wallet {
  balance: number;
  employerBalance: number;
  employeeBalance: number;
  promotionalBalance: number;
}

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
  fundingSource: 'EMPLOYER' | 'EMPLOYEE' | 'PROMOTIONAL' | null;
  bookingId: string | null;
  createdAt: string;
}

export interface CreditPackage {
  id: string;
  credits: number;
  price: number;
  currency: string;
  bonusCredits: number;
}

export interface PurchaseIntent {
  paymentUrl: string;
  packageId: string;
}

// ─── Corporate administration ───────────────────────────────────────────

export interface Organization {
  id: string;
  name: string;
  slug: string;
  status: 'PILOT' | 'ACTIVE' | 'SUSPENDED' | 'TERMINATED';
  employerContribution: number;
  employeeContribution: number;
  monthlyWalletCap: number;
  setupFeeMad: number;
  minimumMonthlyFeeMad: number;
  activeEmployeeFeeMad: number;
  _count?: { members: number; bookings: number };
}

export interface OrganizationMember {
  id: string;
  role: 'EMPLOYEE' | 'ADMIN';
  status: 'INVITED' | 'ACTIVE' | 'SUSPENDED' | 'TERMINATED';
  user: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
  };
}

export interface GymPayable {
  id: string;
  status: 'PENDING' | 'ELIGIBLE' | 'IN_BATCH' | 'PAID' | 'FAILED' | 'DISPUTED' | 'CANCELLED';
  grossAmountMad: number;
  commissionMad: number;
  netAmountMad: number;
  facility: { id: string; name: string };
  partner: { id: string; email: string; firstName: string | null; lastName: string | null };
}

export interface SettlementBatch {
  id: string;
  periodStart: string;
  periodEnd: string;
  status: 'DRAFT' | 'APPROVED' | 'PROCESSING' | 'PAID' | 'FAILED';
  grossAmountMad: number;
  commissionAmountMad: number;
  netAmountMad: number;
  externalReference: string | null;
  paidAt: string | null;
  createdAt: string;
  payables: GymPayable[];
}

// ─── Facility ────────────────────────────────────────────────────────────

export interface Facility {
  id: string;
  name: string;
  description: string | null;
  address: string;
  latitude: number;
  longitude: number;
  photos: string[];
  amenities: string[];
  activities: FacilityActivityType[];
  distanceKm: number | null;
  minCredits: number | null;
  rating: number;
  reviewCount: number;
}

export interface FacilityDetail extends Facility {
  openingHours: Record<string, unknown>;
}

export interface TimeSlot {
  id: string;
  facilityId: string;
  activityType: FacilityActivityType;
  startAt: string;
  endAt: string;
  capacity: number;
  currentBookings: number;
  creditCost: number;
  status: 'OPEN' | 'FULL' | 'CANCELLED';
}

export interface FacilityFilters {
  activity?: FacilityActivityType;
  lat?: number;
  lng?: number;
  maxDistanceKm?: number;
  minRating?: number;
  maxCredits?: number;
  limit?: number;
  offset?: number;
}

export interface TimeSlotFilters {
  activity?: FacilityActivityType;
  dateFrom?: string;
  dateTo?: string;
  status?: 'OPEN' | 'FULL' | 'CANCELLED';
}

// ─── Booking ─────────────────────────────────────────────────────────────

export interface Booking {
  id: string;
  status: string;
  creditsDeducted: number;
  createdAt: string;
  checkedInAt?: string | null;
  slot: TimeSlot & {
    facility: {
      id: string;
      name: string;
      address: string;
      latitude?: number;
      longitude?: number;
      geofencingRadius?: number;
    };
  };
}

export interface BookingInput {
  slotId: string;
}

export interface AccessPass {
  payload: string;
  signature: string;
  expiresAt: string;
}

// ─── Badge ───────────────────────────────────────────────────────────────

export type BadgeCriteriaType = 'CHECKIN_COUNT' | 'ACTIVITY_VARIETY' | 'WEEK_STREAK';

export interface BadgeCriteria {
  type: BadgeCriteriaType;
  value: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  iconUrl: string | null;
  creditReward: number;
  criteria: BadgeCriteria;
  earned: boolean;
  earnedAt: string | null;
}

// ─── User ────────────────────────────────────────────────────────────────

export interface UserProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  avatarUrl: string | null;
  preferredLanguage: string;
  role: string;
}

export interface UpdateUserInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  preferredLanguage?: 'fr' | 'en' | 'ar';
}

// ─── Buddy Sessions ──────────────────────────────────────────────────────

export interface BuddySessionSlot {
  id: string;
  activityType: string;
  startAt: string;
  endAt: string;
  facility: { id: string; name: string; address: string };
}

export interface BuddySession {
  id: string;
  bookingId: string;
  status: string;
  createdAt: string;
  user: { id: string; firstName: string | null; lastName: string | null };
  slot: BuddySessionSlot;
}

// ─── Buddy Connections ───────────────────────────────────────────────────

export interface BuddyConnectionUser {
  id: string;
  firstName: string | null;
  lastName: string | null;
  email: string;
  avatarUrl: string | null;
}

export interface BuddyConnection {
  id: string;
  status: 'PENDING' | 'ACCEPTED' | 'BLOCKED';
  createdAt: string;
  user: BuddyConnectionUser;
  sender: BuddyConnectionUser;
}

// ─── Messages ────────────────────────────────────────────────────────────

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  conversationId: string;
  content: string;
  readAt: string | null;
  createdAt: string;
}

export interface Conversation {
  conversationId: string;
  otherUser: {
    id: string;
    firstName: string | null;
    lastName: string | null;
  };
  lastMessage: Message;
  unreadCount: number;
}

// ─── Partner ─────────────────────────────────────────────────────────────

export interface PartnerDashboardMetric {
  facilityId: string;
  facilityName: string;
  revenueCredits: number;
  checkedInBookings: number;
  totalBookings: number;
  fillRate: number;
  noShows: number;
  activeMembers: number;
  upcomingSlots: number;
}

export interface PartnerDashboard {
  periodStart: string;
  periodEnd: string;
  metrics: PartnerDashboardMetric[];
}

export interface PartnerSlot {
  id: string;
  facilityId: string;
  facilityName: string;
  activityType: FacilityActivityType;
  startAt: string;
  endAt: string;
  capacity: number;
  currentBookings: number;
  creditCost: number;
  status: 'OPEN' | 'FULL' | 'CANCELLED';
}

export interface PartnerCheckIn {
  id: string;
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
  };
  facility: { id: string; name: string };
  activityType: FacilityActivityType;
  checkedInAt: string;
  creditsDeducted: number;
}

export interface PartnerPayout {
  facilityId: string;
  facilityName: string;
  totalCredits: number;
  checkedInBookings: number;
}

export interface PartnerFacility {
  id: string;
  name: string;
  description: string | null;
  address: string;
  amenities: string[];
  openingHours: Record<string, unknown>;
  geofencingRadius: number;
}

export interface PartnerFacilityUpdateInput {
  name?: string;
  description?: string;
  address?: string;
  amenities?: string[];
  openingHours?: Record<string, unknown>;
  geofencingRadius?: number;
}

export interface PartnerSlotInput {
  facilityId: string;
  activityType: FacilityActivityType;
  startAt: string;
  endAt: string;
  capacity: number;
  creditCost: number;
}

export interface PartnerSlotUpdateInput {
  activityType?: FacilityActivityType;
  startAt?: string;
  endAt?: string;
  capacity?: number;
  creditCost?: number;
  status?: 'OPEN' | 'FULL';
}

export interface PartnerDailyCheckIn {
  date: string;
  count: number;
  revenue: number;
}

export interface PartnerActivityBreakdown {
  activityType: string;
  count: number;
  percentage: number;
}

export interface PartnerFacilityPerf {
  id: string;
  name: string;
  checkIns: number;
  revenue: number;
}

export interface PartnerAnalytics {
  period: { start: string; end: string; days: number };
  dailyCheckIns: PartnerDailyCheckIn[];
  activityBreakdown: PartnerActivityBreakdown[];
  facilities: PartnerFacilityPerf[];
  trends: { checkInsChange: number; revenueChange: number };
}

// ─── Report ──────────────────────────────────────────────────────────────

export type ReportReason =
  | 'SPAM'
  | 'HARASSMENT'
  | 'INAPPROPRIATE_CONTENT'
  | 'FAKE_PROFILE'
  | 'OTHER';
