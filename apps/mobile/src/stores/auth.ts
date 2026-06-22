import { create } from 'zustand';
import type { AuthTokens } from '../lib/auth';

interface User {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
}

interface AuthState {
  isAuthenticated: boolean;
  isLoading: boolean;
  user: User | null;
  setAuthenticated: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  loginSuccess: (tokens: AuthTokens, user: User) => void;
  logout: () => void;
}

export const useAuthStore = create<AuthState>(set => ({
  isAuthenticated: false,
  isLoading: true,
  user: null,
  setAuthenticated: user => set({ isAuthenticated: !!user, user }),
  setLoading: loading => set({ isLoading: loading }),
  loginSuccess: (_tokens, user) =>
    set({
      isAuthenticated: true,
      user,
      isLoading: false,
    }),
  logout: () => set({ isAuthenticated: false, user: null, isLoading: false }),
}));
