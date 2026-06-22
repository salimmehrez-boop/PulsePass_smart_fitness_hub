import { create } from 'zustand';
import type { FitnessGoal, ActivityType, FitnessLevel, Frequency } from '../lib/auth';

export interface OnboardingState {
  goals: FitnessGoal[];
  activities: ActivityType[];
  level: FitnessLevel | null;
  frequency: Frequency | null;
  setGoals: (goals: FitnessGoal[]) => void;
  setActivities: (activities: ActivityType[]) => void;
  setLevel: (level: FitnessLevel) => void;
  setFrequency: (frequency: Frequency) => void;
  reset: () => void;
}

export const useOnboardingStore = create<OnboardingState>(set => ({
  goals: [],
  activities: [],
  level: null,
  frequency: null,
  setGoals: goals => set({ goals }),
  setActivities: activities => set({ activities }),
  setLevel: level => set({ level }),
  setFrequency: frequency => set({ frequency }),
  reset: () => set({ goals: [], activities: [], level: null, frequency: null }),
}));
