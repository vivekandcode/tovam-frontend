import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { FormField } from './FormField';

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      required,
      options,
      placeholder,
      className = '',
      ...props
    },
    ref,
  ) => {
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
        <select
          ref={ref}
          id={fieldId}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          className={`w-full rounded-xl border bg-surface-input px-4 py-2.5 text-sm text-text outline-none transition disabled:cursor-not-allowed disabled:opacity-50 ${
            error
              ? 'border-rose-400/70 focus:border-rose-400'
              : 'border-border focus:border-primary-hover'
          } ${className}`}
          {...props}
        >
          {placeholder && <option value="">{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </FormField>
    );
  },
);

Select.displayName = 'Select';

