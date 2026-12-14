import { useRef } from 'react';
import { Link, useNavigate } from 'react-router';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import {
  Button,
  Input,
  scrollToFirstError,
  useToast,
} from '../../components/common';
import { AuthLayout } from './AuthLayout';
import { registerSchema, type RegisterFormValues } from './schema';
import { useRegister } from './useAuth';

export function RegisterPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const registerMutation = useRegister();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      name: '',
      email: '',
      password: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    try {
      await registerMutation.mutateAsync({
        name: values.name,
        email: values.email,
        password: values.password,
      });
      showToast('Account created successfully', 'success');
      navigate('/', { replace: true });
    } catch {
      // Error is displayed inline below
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Sign up to start using your Personal AI Assistant."
    >
      <form
        ref={formRef}
        noValidate
        onSubmit={handleSubmit(onSubmit, () => {
          requestAnimationFrame(() => scrollToFirstError(formRef.current));
        })}
        className="space-y-4"
      >
        {registerMutation.isError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-200"
          >
            {registerMutation.error.message}
          </div>
        )}

        <Input
          label="Full name"
          type="text"
          autoComplete="name"
          required
          maxLength={120}
          placeholder="Your name"
          error={errors.name?.message}
          {...register('name')}
        />

        <Input
          label="Email"
          type="email"
          autoComplete="email"
          required
          maxLength={255}
          placeholder="you@example.com"
          error={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          maxLength={128}
          placeholder="At least 8 characters"
          error={errors.password?.message}
          {...register('password')}
        />

        <Input
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          required
          maxLength={128}
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button
          type="submit"
          loading={registerMutation.isPending}
          className="w-full"
        >
          Create account
        </Button>

        <p className="pt-1 text-center text-xs text-text-muted">
          Already have an account?{' '}
          <Link
            to="/login"
            className="font-medium text-primary-soft transition hover:text-primary-subtle"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}

