import type {
  UserProfile,
  FitnessProfile,
  Wallet,
  Booking,
  Badge,
} from '@pulsepass/api-client';

export interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: UserProfile | null;
  fitnessProfile: FitnessProfile | null;
  wallet: Wallet | null;
  bookings: Booking[];
  badges: Badge[];

  setUser: (user: UserProfile) => void;
  setFitnessProfile: (profile: FitnessProfile) => void;
  setWallet: (wallet: Wallet) => void;
  setBookings: (bookings: Booking[]) => void;
  setBadges: (badges: Badge[]) => void;
  loginSuccess: (user: UserProfile) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
}
