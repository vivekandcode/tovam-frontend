import { useRef, useState } from 'react';
import { Link } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button, Input, scrollToFirstError } from '../../components/common';
import { AuthLayout } from './AuthLayout';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from './schema';
import { useForgotPassword } from './useAuth';

export function ForgotPasswordPage() {
  const formRef = useRef<HTMLFormElement>(null);
  const forgotMutation = useForgotPassword();
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: { email: '' },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    try {
      const result = await forgotMutation.mutateAsync(values);
      setSubmittedMessage(result.message);
    } catch {
      // Error is displayed inline below
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="Enter your email and we will send password reset instructions."
    >
      {submittedMessage ? (
        <div className="space-y-5">
          <div
            role="status"
            className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200"
          >
            {submittedMessage}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <Link
              to="/reset-password"
              className="font-medium text-primary-soft transition hover:text-primary-subtle"
            >
              Have a reset token? Reset password
            </Link>
            <Link
              to="/login"
              className="font-medium text-text-muted transition hover:text-text"
            >
              Back to sign in
            </Link>
          </div>
        </div>
      ) : (
        <form
          ref={formRef}
          noValidate
          onSubmit={handleSubmit(onSubmit, () => {
            requestAnimationFrame(() => scrollToFirstError(formRef.current));
          })}
          className="space-y-4"
        >
          {forgotMutation.isError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
            >
              {forgotMutation.error.message}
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

          <Button
            type="submit"
            loading={forgotMutation.isPending}
            className="w-full"
          >
            Send reset instructions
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
      )}
    </AuthLayout>
  );
}

