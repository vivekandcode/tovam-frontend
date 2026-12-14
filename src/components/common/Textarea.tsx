import {
  forwardRef,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  type InputEvent,
  type TextareaHTMLAttributes,
} from 'react';
import { FormField } from './FormField';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  resizable?: boolean;
  autoResize?: boolean;
  maxRows?: number;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      id,
      label,
      error,
      helperText,
      required,
      resizable,
      autoResize = false,
      maxRows = 10,
      className = '',
      onInput,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    const internalRef = useRef<HTMLTextAreaElement | null>(null);
    const describedBy = error
      ? `${fieldId}-error`
      : helperText
        ? `${fieldId}-helper`
        : undefined;

    const isResizable = resizable ?? !autoResize;

    const setRefs = useCallback(
      (node: HTMLTextAreaElement | null) => {
        internalRef.current = node;
        if (typeof ref === 'function') {
          ref(node);
        } else if (ref) {
          ref.current = node;
        }
      },
      [ref],
    );

    const adjustHeight = useCallback(() => {
      const el = internalRef.current;
      if (!el || !autoResize) return;

      el.style.height = 'auto';
      const computed = window.getComputedStyle(el);
      const lineHeight =
        parseFloat(computed.lineHeight) || parseFloat(computed.fontSize) * 1.4 || 20;
      const paddingTop = parseFloat(computed.paddingTop) || 0;
      const paddingBottom = parseFloat(computed.paddingBottom) || 0;
      const borderTop = parseFloat(computed.borderTopWidth) || 0;
      const borderBottom = parseFloat(computed.borderBottomWidth) || 0;

      const maxInnerHeight = lineHeight * maxRows + paddingTop + paddingBottom;
      const isBorderBox = computed.boxSizing === 'border-box';
      const contentHeight = el.scrollHeight;
      const clampedInnerHeight = Math.min(contentHeight, maxInnerHeight);

      el.style.height = isBorderBox
        ? `${clampedInnerHeight + borderTop + borderBottom}px`
        : `${clampedInnerHeight - paddingTop - paddingBottom}px`;

      el.style.overflowY = contentHeight > maxInnerHeight + 1 ? 'auto' : 'hidden';
    }, [autoResize, maxRows]);

    useLayoutEffect(() => {
      adjustHeight();
    }, [adjustHeight, props.value]);

    function handleInput(event: InputEvent<HTMLTextAreaElement>) {
      adjustHeight();
      onInput?.(event);
    }

    return (
      <FormField
        id={fieldId}
        label={label}
        required={required}
        error={error}
        helperText={helperText}
      >
        <textarea
          ref={setRefs}
          id={fieldId}
          required={required}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          onInput={handleInput}
          className={`block min-h-[42px] w-full ${isResizable ? 'resize-y' : 'resize-none'} rounded-xl border bg-surface-input px-4 py-2.5 text-sm leading-5 text-text outline-none transition placeholder:text-text-muted disabled:cursor-not-allowed disabled:opacity-50 ${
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

