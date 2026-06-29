export {
  register,
  login,
  logout,
  resendVerificationEmail,
  verifyEmailToken,
  forgotPassword,
  resetPassword,
  getFitnessProfile,
  updateFitnessProfile,
} from '@pulsepass/api-client';

export type {
  RegisterInput,
  LoginInput,
  AuthTokens,
  VerificationResponse,
  ForgotPasswordInput,
  ResetPasswordInput,
  FitnessProfile,
  FitnessProfileInput,
  FitnessGoal,
  ActivityType,
  FitnessLevel,
  Frequency,
} from '@pulsepass/api-client';
