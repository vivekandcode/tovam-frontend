import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'sm' | 'md';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border border-transparent bg-primary text-white hover:bg-primary-hover focus-visible:ring-primary-hover',
  secondary:
    'border border-border bg-surface-hover text-text hover:opacity-90 focus-visible:ring-primary-hover',
  danger:
    'border border-transparent bg-rose-600 text-white hover:bg-rose-500 focus-visible:ring-rose-400',
  ghost:
    'border border-transparent text-text-secondary hover:bg-surface-hover hover:text-text focus-visible:ring-primary-hover',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[34px] px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'min-h-[42px] px-4 py-2 text-sm rounded-xl gap-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      leftIcon,
      type = 'button',
      className = '',
      children,
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-bg disabled:cursor-not-allowed disabled:opacity-50 ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
        {...props}
      >
        {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : leftIcon}
        {children}
      </button>
    );
  },
);

Button.displayName = 'Button';

