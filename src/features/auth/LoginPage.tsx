import { useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Button,
  Input,
  scrollToFirstError,
  useToast,
} from '../../components/common';
import { AuthLayout } from './AuthLayout';
import { loginSchema, type LoginFormValues } from './schema';
import { useLogin } from './useAuth';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const loginMutation = useLogin();

  const from =
    (location.state as { from?: { pathname?: string } } | null)?.from?.pathname ??
    '/';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  async function onSubmit(values: LoginFormValues) {
    try {
      await loginMutation.mutateAsync(values);
      showToast('Signed in successfully', 'success');
      navigate(from, { replace: true });
    } catch {
      // Error is displayed inline below
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to access your Personal AI Assistant."
    >
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit(onSubmit, () => {
          requestAnimationFrame(() => scrollToFirstError(formRef.current));
        })}
        className="space-y-4"
      >
        {loginMutation.isError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
          >
            {loginMutation.error.message}
          </div>
        )}

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="Enter your password"
          error={errors.password?.message}
          {...register('password')}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-medium text-primary-soft transition hover:text-primary-subtle"
          >
            Forgot password?
          </Link>
        </div>

        <Button
          type="submit"
          loading={loginMutation.isPending}
          className="w-full"
        >
          Sign in
        </Button>

        <p className="pt-1 text-center text-xs text-text-muted">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-medium text-primary-soft transition hover:text-primary-subtle"
          >
            Sign up
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

