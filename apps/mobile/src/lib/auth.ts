import { api } from './api';
import { saveTokens, clearTokens } from './secureStorage';

export interface RegisterInput {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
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

export async function register(input: RegisterInput): Promise<AuthTokens> {
  const data = (await api.post('/auth/register', input)) as AuthTokens;
  await saveTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function login(input: LoginInput): Promise<AuthTokens> {
  const data = (await api.post('/auth/login', input)) as AuthTokens;
  await saveTokens(data.accessToken, data.refreshToken);
  return data;
}

export async function logout(): Promise<void> {
  const refreshToken = null; // Optional: retrieve from secure storage if needed
  if (refreshToken) {
    await api.post('/auth/logout', { refreshToken }).catch(() => {});
  }
  await clearTokens();
}

export interface VerificationResponse {
  success: boolean;
  message: string;
}

export async function resendVerificationEmail(): Promise<VerificationResponse> {
  return (await api.post('/auth/resend-verification')) as VerificationResponse;
}

export async function verifyEmailToken(token: string): Promise<VerificationResponse> {
  return (await api.get(
    `/auth/verify-email?token=${encodeURIComponent(token)}`
  )) as VerificationResponse;
}

export interface ForgotPasswordInput {
  email: string;
}

export interface ResetPasswordInput {
  token: string;
  password: string;
}

export async function forgotPassword(input: ForgotPasswordInput): Promise<VerificationResponse> {
  return (await api.post('/auth/forgot-password', input)) as VerificationResponse;
}

export async function resetPassword(input: ResetPasswordInput): Promise<VerificationResponse> {
  return (await api.post('/auth/reset-password', input)) as VerificationResponse;
}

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

export interface FitnessProfile {
  goals: FitnessGoal[];
  activities: ActivityType[];
  level: FitnessLevel;
  frequency: Frequency;
  injuries: string[];
}

export type FitnessProfileInput = Partial<FitnessProfile>;

export async function getFitnessProfile(): Promise<FitnessProfile> {
  return (await api.get('/fitness-profile')) as FitnessProfile;
}

export async function updateFitnessProfile(input: FitnessProfileInput): Promise<FitnessProfile> {
  return (await api.patch('/fitness-profile', input)) as FitnessProfile;
}

export interface Wallet {
  balance: number;
}

export interface Transaction {
  id: string;
  type: string;
  amount: number;
  currency: string;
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
  clientSecret: string;
  packageId: string;
}

export async function getWallet(): Promise<Wallet> {
  return (await api.get('/wallet')) as Wallet;
}

export async function getCreditPackages(): Promise<CreditPackage[]> {
  return (await api.get('/wallet/packages')) as CreditPackage[];
}

export async function getTransactions(): Promise<Transaction[]> {
  return (await api.get('/wallet/transactions')) as Transaction[];
}

export async function createPurchaseIntent(packageId: string): Promise<PurchaseIntent> {
  return (await api.post('/wallet/purchase', { packageId })) as PurchaseIntent;
}

export async function simulatePurchase(packageId: string): Promise<Wallet> {
  return (await api.post('/wallet/simulate', { packageId })) as Wallet;
}

export type FacilityActivityType =
  | 'YOGA'
  | 'PADEL'
  | 'SWIMMING'
  | 'CROSSFIT'
  | 'RUNNING'
  | 'PILATES'
  | 'MUSCULATION'
  | 'BOXING'
  | 'DANCE';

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

export async function getFacilities(filters: FacilityFilters = {}): Promise<Facility[]> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined) {
      params.append(key, String(value));
    }
  });
  return (await api.get(`/facilities?${params.toString()}`)) as Facility[];
}

export async function getFacility(id: string): Promise<FacilityDetail> {
  return (await api.get(`/facilities/${id}`)) as FacilityDetail;
}

export async function getFacilitySlots(
  id: string,
  filters: TimeSlotFilters = {}
): Promise<TimeSlot[]> {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined) {
      params.append(key, String(value));
    }
  });
  return (await api.get(`/facilities/${id}/slots?${params.toString()}`)) as TimeSlot[];
}

export async function getSlot(facilityId: string, slotId: string): Promise<TimeSlot> {
  return (await api.get(`/facilities/${facilityId}/slots/${slotId}`)) as TimeSlot;
}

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

export async function createBooking(input: BookingInput): Promise<Booking> {
  return (await api.post('/bookings', input)) as Booking;
}

export async function getBookings(): Promise<Booking[]> {
  return (await api.get('/bookings')) as Booking[];
}

export async function cancelBooking(bookingId: string): Promise<{ creditsRefunded: number }> {
  return (await api.patch(`/bookings/${bookingId}/cancel`, {})) as { creditsRefunded: number };
}

export interface AccessPass {
  payload: string;
  signature: string;
  expiresAt: string;
}

export async function generateAccessPass(bookingId: string): Promise<AccessPass> {
  return (await api.get(`/bookings/${bookingId}/pass`)) as AccessPass;
}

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

export async function getBadges(): Promise<Badge[]> {
  return (await api.get('/badges')) as Badge[];
}

export async function savePushToken(token: string, platform: string): Promise<void> {
  await api.post('/users/me/push-token', { token, platform });
}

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

export async function getProfile(): Promise<UserProfile> {
  return (await api.get('/users/me')) as UserProfile;
}

export async function updateUser(input: UpdateUserInput): Promise<UserProfile> {
  return (await api.patch('/users/me', input)) as UserProfile;
}

// ─── Buddy sessions ───────────────────────────────────────────────────────────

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

export async function getBuddySessions(): Promise<BuddySession[]> {
  return (await api.get('/buddy-sessions')) as BuddySession[];
}

export async function openBuddySession(bookingId: string): Promise<void> {
  await api.post('/buddy-sessions', { bookingId });
}

export async function closeBuddySession(bookingId: string): Promise<void> {
  await api.delete(`/buddy-sessions/${bookingId}`);
}

export async function getBuddySessionStatus(bookingId: string): Promise<{ isOpen: boolean }> {
  return (await api.get(`/buddy-sessions/${bookingId}/status`)) as { isOpen: boolean };
}

// ─── Modération ───────────────────────────────────────────────────────────────

export type ReportReason =
  | 'SPAM'
  | 'HARASSMENT'
  | 'INAPPROPRIATE_CONTENT'
  | 'FAKE_PROFILE'
  | 'OTHER';

export async function blockUser(userId: string): Promise<void> {
  await api.post(`/users/${userId}/block`);
}

export async function unblockUser(userId: string): Promise<void> {
  await api.delete(`/users/${userId}/block`);
}

export async function reportUser(
  userId: string,
  reason: ReportReason,
  details?: string
): Promise<void> {
  await api.post(`/users/${userId}/report`, { reason, details });
}

// ─── Messagerie ───────────────────────────────────────────────────────────────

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
  otherUser: { id: string; firstName: string | null; lastName: string | null };
  lastMessage: Message;
  unreadCount: number;
}

export async function getConversations(): Promise<Conversation[]> {
  return (await api.get('/messages/conversations')) as Conversation[];
}

export async function getConversation(otherUserId: string): Promise<Message[]> {
  return (await api.get(`/messages/conversations/${otherUserId}`)) as Message[];
}

export async function sendMessage(receiverId: string, content: string): Promise<Message> {
  return (await api.post('/messages', { receiverId, content })) as Message;
}

// ─── Partner space ────────────────────────────────────────────────────────────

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
  user: { id: string; firstName: string | null; lastName: string | null; email: string };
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

export async function getPartnerDashboard(): Promise<PartnerDashboard> {
  return (await api.get('/partner/dashboard')) as PartnerDashboard;
}

export async function getPartnerSlots(facilityId?: string): Promise<PartnerSlot[]> {
  const params = facilityId ? `?facilityId=${facilityId}` : '';
  return (await api.get(`/partner/slots${params}`)) as PartnerSlot[];
}

export async function createPartnerSlot(input: PartnerSlotInput): Promise<PartnerSlot> {
  return (await api.post('/partner/slots', input)) as PartnerSlot;
}

export async function updatePartnerSlot(
  slotId: string,
  input: PartnerSlotUpdateInput
): Promise<PartnerSlot> {
  return (await api.patch(`/partner/slots/${slotId}`, input)) as PartnerSlot;
}

export async function cancelPartnerSlot(slotId: string): Promise<void> {
  await api.delete(`/partner/slots/${slotId}`);
}

export async function getPartnerCheckIns(facilityId?: string): Promise<PartnerCheckIn[]> {
  const params = facilityId ? `?facilityId=${facilityId}` : '';
  return (await api.get(`/partner/check-ins${params}`)) as PartnerCheckIn[];
}

export async function getPartnerPayouts(): Promise<PartnerPayout[]> {
  return (await api.get('/partner/payouts')) as PartnerPayout[];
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

export async function getPartnerAnalytics(days = 30): Promise<PartnerAnalytics> {
  return (await api.get(`/partner/analytics?days=${days}`)) as PartnerAnalytics;
}

export async function exportPartnerPayoutsCsv(): Promise<string> {
  return (await api.get('/partner/payouts/export')) as string;
}

export async function getPartnerFacilities(): Promise<PartnerFacility[]> {
  return (await api.get('/partner/facilities')) as PartnerFacility[];
}

export async function updatePartnerFacility(
  facilityId: string,
  input: PartnerFacilityUpdateInput
): Promise<PartnerFacility> {
  return (await api.patch(`/partner/facilities/${facilityId}`, input)) as PartnerFacility;
}

export async function sendPartnerPush(input: {
  facilityId?: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<{ sent: number }> {
  return (await api.post('/partner/push', input)) as { sent: number };
}
