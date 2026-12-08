import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import { FormField } from './FormField';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ id, label, error, helperText, required, className = '', ...props }, ref) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const describedBy = error
      ? `${fieldId}-error`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

    return (
      <FormField
        id={fieldId}
        label={label}
        required={required}
        error={error}
        helperText={helperText}
      >
        <textarea
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`w-full resize-y rounded-xl border bg-surface-input px-4 py-2.5 text-sm text-text outline-none transition placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? 'border-rose-400/70 focus:border-rose-400'
              : 'border-border focus:border-primary-hover'
          } ${className}`}
          {...props}
        />
      </FormField>
    );
  },
);

Textarea.displayName = 'Textarea';

