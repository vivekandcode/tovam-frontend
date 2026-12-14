import { forwardRef, useId } from 'react';
import ReactDatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Calendar } from 'lucide-react';
import { FormField } from './FormField';

export interface DatePickerProps {
  id?: string;
  name?: string;
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  isClearable?: boolean;
  minDate?: Date;
  maxDate?: Date;
  dateFormat?: string;
  className?: string;
  'aria-label'?: string;
}

function parseLocalDate(value?: string): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const [, year, month, day] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

function formatLocalDate(date: Date | null): string {
  if (!date) return '';
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(
  (
    {
      id,
      name,
      label,
      error,
      helperText,
      required,
      disabled = false,
      value,
      onChange,
      onBlur,
      placeholder = 'Select date',
      isClearable = true,
      minDate,
      maxDate,
      dateFormat = 'MMM d, yyyy',
      className = '',
      'aria-label': ariaLabel,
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

    const selectedDate = parseLocalDate(value);

    return (
      <FormField
        id={fieldId}
        label={label}
        required={required}
        error={error}
        helperText={helperText}
      >
        <div className="relative">
          <Calendar
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 z-10 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <ReactDatePicker
            id={fieldId}
            name={name}
            selected={selectedDate}
            onChange={(date: Date | null) => onChange?.(formatLocalDate(date))}
            onBlur={onBlur}
            placeholderText={placeholder}
            disabled={disabled}
            isClearable={isClearable && !disabled && Boolean(selectedDate)}
            minDate={minDate}
            maxDate={maxDate}
            dateFormat={dateFormat}
            showPopperArrow={false}
            popperPlacement="bottom-start"
            wrapperClassName="w-full"
            ariaInvalid={error ? 'true' : undefined}
            ariaDescribedBy={describedBy}
            ariaLabelledBy={ariaLabel ? undefined : undefined}
            customInput={
              <input
                ref={ref}
                aria-label={ariaLabel}
                aria-invalid={error ? 'true' : undefined}
                aria-describedby={describedBy}
                className={`min-h-[42px] w-full rounded-xl border bg-surface-input py-2 pr-9 pl-10 text-sm leading-5 text-text outline-none transition placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50 ${
                  error
                    ? 'border-rose-400/70 focus:border-rose-400'
                    : 'border-border focus:border-primary-hover'
                } ${className}`}
              />
            }
          />
        </div>
      </FormField>
    );
  },
);

DatePicker.displayName = 'DatePicker';
