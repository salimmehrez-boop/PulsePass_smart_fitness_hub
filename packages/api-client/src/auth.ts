import { api } from './client';
import { getTokenStorage } from './storage';
import type {
  RegisterInput,
  LoginInput,
  AuthTokens,
  VerificationResponse,
  ForgotPasswordInput,
  ResetPasswordInput,
} from './types';

export async function register(input: RegisterInput): Promise<AuthTokens> {
  const data = (await api.post('/auth/register', input)) as AuthTokens;
  const s = getTokenStorage();
  if (s) {
    await s.saveTokens(data.accessToken, data.refreshToken);
  }
  return data;
}

export async function login(input: LoginInput): Promise<AuthTokens> {
  const data = (await api.post('/auth/login', input)) as AuthTokens;
  const s = getTokenStorage();
  if (s) {
    await s.saveTokens(data.accessToken, data.refreshToken);
  }
  return data;
}

export async function logout(): Promise<void> {
  const s = getTokenStorage();
  if (s) {
    const refreshToken = await s.getRefreshToken();
    if (refreshToken) {
      await api.post('/auth/logout', { refreshToken }).catch(() => {});
    }
    await s.clearTokens();
  }
}

export async function resendVerificationEmail(): Promise<VerificationResponse> {
  return (await api.post('/auth/resend-verification')) as VerificationResponse;
}

export async function verifyEmailToken(token: string): Promise<VerificationResponse> {
  return (await api.get(
    `/auth/verify-email?token=${encodeURIComponent(token)}`,
  )) as VerificationResponse;
}

export async function forgotPassword(
  input: ForgotPasswordInput,
): Promise<VerificationResponse> {
  return (await api.post('/auth/forgot-password', input)) as VerificationResponse;
}

export async function resetPassword(
  input: ResetPasswordInput,
): Promise<VerificationResponse> {
  return (await api.post('/auth/reset-password', input)) as VerificationResponse;
}
