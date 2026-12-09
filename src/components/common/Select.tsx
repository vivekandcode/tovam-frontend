import { forwardRef, useId } from 'react';
import ReactSelect, {
  type ClassNamesConfig,
  type GroupBase,
  type SelectInstance,
  type StylesConfig,
} from 'react-select';
import { FormField } from './FormField';

export interface SelectOption {
  label: string;
  value: string;
  isDisabled?: boolean;
}

export interface SelectProps {
  id?: string;
  name?: string;
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  disabled?: boolean;
  options: SelectOption[];
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  isSearchable?: boolean;
  isClearable?: boolean;
  size?: 'sm' | 'md';
  className?: string;
  'aria-label'?: string;
}

export const Select = forwardRef<
  SelectInstance<SelectOption, false, GroupBase<SelectOption>>,
  SelectProps
>(
  (
    {
      id,
      name,
      label,
      error,
      helperText,
      required,
      disabled = false,
      options,
      value,
      onChange,
      onBlur,
      placeholder = 'Select...',
      isSearchable = false,
      isClearable = false,
      size = 'md',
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

    const selectedOption =
      options.find((option) => option.value === value) ?? null;

    const classNames: ClassNamesConfig<
      SelectOption,
      false,
      GroupBase<SelectOption>
    > = {
      container: () => `w-full ${className}`,
      control: ({ isFocused, isDisabled }) =>
        `w-full rounded-xl border bg-surface-input text-text transition outline-none ${
          size === 'sm' ? 'min-h-[34px] px-2.5 py-1 text-xs' : 'min-h-[42px] px-3.5 py-1.5 text-sm'
        } ${
          error
            ? 'border-rose-400/70'
            : isFocused
              ? 'border-primary-hover'
              : 'border-border'
        } ${isDisabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`,
      valueContainer: () => 'gap-1 py-0.5',
      placeholder: () => 'text-text-muted',
      singleValue: () => 'text-text',
      input: () => 'text-text',
      indicatorsContainer: () => 'gap-1 text-text-muted',
      clearIndicator: () =>
        'cursor-pointer rounded p-0.5 text-text-muted hover:text-text',
      dropdownIndicator: ({ selectProps }) =>
        `cursor-pointer p-0.5 text-text-muted transition-transform ${
          selectProps.menuIsOpen ? 'rotate-180 text-text' : 'hover:text-text'
        }`,
      menu: () =>
        'mt-1.5 overflow-hidden rounded-xl border border-border bg-surface shadow-lg',
      menuList: () => 'max-h-60 overflow-y-auto p-1',
      option: ({ isSelected, isFocused, isDisabled }) =>
        `cursor-pointer rounded-lg px-3 py-2 text-sm transition ${
          isDisabled
            ? 'cursor-not-allowed opacity-40'
            : isSelected
              ? 'bg-primary text-white font-medium'
              : isFocused
                ? 'bg-surface-hover text-text'
                : 'text-text'
        }`,
      noOptionsMessage: () => 'px-3 py-2 text-sm text-text-muted',
    };

    const styles: StylesConfig<SelectOption, false, GroupBase<SelectOption>> = {
      menuPortal: (base) => ({ ...base, zIndex: 60 }),
    };

    return (
      <FormField
        id={fieldId}
        label={label}
        required={required}
        error={error}
        helperText={helperText}
      >
        <ReactSelect<SelectOption, false>
          ref={ref}
          inputId={fieldId}
          name={name}
          unstyled
          options={options}
          value={selectedOption}
          onChange={(option) => onChange?.(option ? option.value : '')}
          onBlur={onBlur}
          placeholder={placeholder}
          isDisabled={disabled}
          isSearchable={isSearchable}
          isClearable={isClearable}
          menuPlacement="auto"
          menuPortalTarget={typeof document !== 'undefined' ? document.body : undefined}
          aria-label={ariaLabel}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          classNames={classNames}
          styles={styles}
        />
      </FormField>
    );
  },
);

Select.displayName = 'Select';
