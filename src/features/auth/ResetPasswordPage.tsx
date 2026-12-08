import { useRef } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Button,
  Input,
  scrollToFirstError,
  useToast,
} from '../../components/common';
import { AuthLayout } from './AuthLayout';
import { resetPasswordSchema, type ResetPasswordFormValues } from './schema';
import { useResetPassword } from './useAuth';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const resetMutation = useResetPassword();

  const initialToken = searchParams.get('token') ?? '';

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      token: initialToken,
      newPassword: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: ResetPasswordFormValues) {
    try {
      const result = await resetMutation.mutateAsync({
        token: values.token,
        newPassword: values.newPassword,
      });
      showToast(result.message, 'success');
      navigate('/login');
    } catch {
      // Error is displayed inline below
    }
  }

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Enter your reset token and choose a new password."
    >
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit(onSubmit, () => {
          requestAnimationFrame(() => scrollToFirstError(formRef.current));
        })}
        className="space-y-4"
      >
        {resetMutation.isError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
          >
            {resetMutation.error.message}
          </div>
        )}

        <Input
          label="Reset token"
          type="text"
          required
          placeholder="Paste your password reset token"
          error={errors.token?.message}
          {...register('token')}
        />

        <Input
          label="New password"
          type="password"
          autoComplete="new-password"
          required
          placeholder="At least 8 characters"
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />

        <Input
          label="Confirm new password"
          type="password"
          autoComplete="new-password"
          required
          placeholder="Re-enter your new password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button
          type="submit"
          loading={resetMutation.isPending}
          className="w-full"
        >
          Reset password
        </Button>

        <div className="pt-1 text-center">
          <Link
            to="/login"
            className="text-xs font-medium text-text-muted transition hover:text-text"
          >
            Back to sign in
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}

