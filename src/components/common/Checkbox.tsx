import { forwardRef, useId, type InputHTMLAttributes } from 'react';

export interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  ({ id, label, description, error, className = '', ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const errorId = `${fieldId}-error`;
    const descId = `${fieldId}-desc`;

    return (
      <div className="space-y-1">
        <label
          htmlFor={fieldId}
          className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-input p-3.5 transition hover:border-primary/40"
        >
          <input
            ref={ref}
            id={fieldId}
            type="checkbox"
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={error ? errorId : description ? descId : undefined}
            className={`mt-0.5 h-4 w-4 rounded border-border accent-primary ${className}`}
            {...props}
          />
          <span className="space-y-0.5">
            <span className="block text-sm font-medium text-text">{label}</span>
            {description && (
              <span id={descId} className="block text-xs text-text-muted">
                {description}
              </span>
            )}
          </span>
        </label>
        {error && (
          <p id={errorId} role="alert" className="text-xs text-rose-600 dark:text-rose-300">
            {error}
          </p>
        )}
      </div>
    );
  },
);

Checkbox.displayName = 'Checkbox';

