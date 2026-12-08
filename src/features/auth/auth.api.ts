import { apiRequest } from '../../lib/api';
import type {
  AuthResponse,
  AuthUser,
  ForgotPasswordInput,
  LoginInput,
  MessageResponse,
  ResetPasswordInput,
} from '../../types/auth';

export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
};

export const login = (input: LoginInput) =>
  apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const forgotPassword = (input: ForgotPasswordInput) =>
  apiRequest<MessageResponse>('/auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const resetPassword = (input: ResetPasswordInput) =>
  apiRequest<MessageResponse>('/auth/reset-password', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const getMe = () => apiRequest<AuthUser>('/auth/me');

