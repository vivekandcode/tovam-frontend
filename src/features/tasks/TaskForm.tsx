import { useEffect, useRef } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import {
  Button,
  DatePicker,
  Input,
  Select,
  Textarea,
  scrollToFirstError,
} from '../../components/common';
import { ApiError } from '../../lib/api';
import { taskFormSchema, type TaskFormValues } from './schema';

export interface TaskFormProps {
  mode: 'create' | 'edit';
  defaultValues?: Partial<TaskFormValues>;
  isSubmitting?: boolean;
  serverError?: Error | null;
  onSubmit: (values: TaskFormValues) => void | Promise<void>;
  onCancel: () => void;
}

const statusOptions = [
  { label: 'To do', value: 'todo' },
  { label: 'In progress', value: 'in_progress' },
  { label: 'Done', value: 'done' },
];

export function TaskForm({
  mode,
  defaultValues,
  isSubmitting = false,
  serverError,
  onSubmit,
  onCancel,
}: TaskFormProps) {
  const formRef = useRef<HTMLFormElement>(null);

  const {
    control,
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<TaskFormValues>({
    resolver: zodResolver(taskFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    defaultValues: {
      title: defaultValues?.title ?? '',
      description: defaultValues?.description ?? '',
      status: defaultValues?.status ?? 'todo',
      dueAt: defaultValues?.dueAt ?? '',
    },
  });

  useEffect(() => {
    if (serverError instanceof ApiError && serverError.fieldErrors) {
      for (const [field, message] of Object.entries(serverError.fieldErrors)) {
        if (
          field === 'title' ||
          field === 'description' ||
          field === 'status' ||
          field === 'dueAt'
        ) {
          setError(field, { type: 'server', message });
        }
      }
      requestAnimationFrame(() => scrollToFirstError(formRef.current));
    }
  }, [serverError, setError]);

  const unmappedServerError =
    serverError && !(serverError instanceof ApiError && serverError.fieldErrors)
      ? serverError.message
      : null;

  return (
    <form
      ref={formRef}
      noValidate
      onSubmit={handleSubmit(
        (values) => onSubmit(values),
        () => {
          requestAnimationFrame(() => scrollToFirstError(formRef.current));
        },
      )}
      className="space-y-5"
    >
      {unmappedServerError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-400/20 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
        >
          {unmappedServerError}
        </div>
      )}

      <Input
        label="Title"
        required
        maxLength={180}
        placeholder="What needs to get done?"
        error={errors.title?.message}
        {...register('title')}
      />

      <Textarea
        label="Description"
        rows={4}
        placeholder="Add context, links, or notes (optional)"
        error={errors.description?.message}
        {...register('description')}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={control}
          name="status"
          render={({ field }) => (
            <Select
              label="Status"
              required
              options={statusOptions}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.status?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="dueAt"
          render={({ field }) => (
            <DatePicker
              label="Due date"
              value={field.value ?? ''}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.dueAt?.message}
            />
          )}
        />
      </div>

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
        <Button variant="secondary" onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {mode === 'create' ? 'Create task' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}

