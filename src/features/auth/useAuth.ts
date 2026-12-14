import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  authKeys,
  forgotPassword,
  getMe,
  login,
  register,
  resetPassword,
} from './auth.api';
import {
  clearAccessToken,
  getAccessToken,
  setAccessToken,
} from './auth.storage';
import type {
  ForgotPasswordInput,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '../../types/auth';

export function useCurrentUser() {
  const hasToken = Boolean(getAccessToken());
  return useQuery({
    queryKey: authKeys.me(),
    queryFn: getMe,
    enabled: hasToken,
    retry: false,
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RegisterInput) => register(input),
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      queryClient.setQueryData(authKeys.me(), data.user);
    },
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (data) => {
      setAccessToken(data.accessToken);
      queryClient.setQueryData(authKeys.me(), data.user);
    },
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (input: ForgotPasswordInput) => forgotPassword(input),
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: ResetPasswordInput) => resetPassword(input),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return () => {
    clearAccessToken();
    queryClient.removeQueries({ queryKey: authKeys.all });
  };
}

