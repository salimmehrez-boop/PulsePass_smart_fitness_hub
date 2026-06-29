import { api } from './client';
import type {
  UserProfile,
  UpdateUserInput,
  FitnessProfile,
  FitnessProfileInput,
} from './types';

export async function getProfile(): Promise<UserProfile> {
  return (await api.get('/users/me')) as UserProfile;
}

export async function updateUser(input: UpdateUserInput): Promise<UserProfile> {
  return (await api.patch('/users/me', input)) as UserProfile;
}

export async function getFitnessProfile(): Promise<FitnessProfile> {
  return (await api.get('/fitness-profile')) as FitnessProfile;
}

export async function updateFitnessProfile(
  input: FitnessProfileInput,
): Promise<FitnessProfile> {
  return (await api.patch('/fitness-profile', input)) as FitnessProfile;
}
