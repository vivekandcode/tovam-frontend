import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Tag } from 'lucide-react';
import {
  Button,
  DatePicker,
  Input,
  Modal,
  Select,
  scrollToFirstError,
  useToast,
} from '../../components/common';
import type { Expense, ExpenseType } from '../../types/expense';
import type { SupportedCurrency } from '../../types/settings';
import { CURRENCY_OPTIONS } from '../settings/currency.utils';
import { expenseFormSchema, type ExpenseFormValues } from './schema';
import { useCreateExpense, useUpdateExpense } from './useExpenses';

export interface ExpenseFormModalProps {
  open: boolean;
  onClose: () => void;
  expense: Expense | null;
  expenseTypes: ExpenseType[];
  currency: string;
  onOpenManageTypes: () => void;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function ExpenseFormModal({
  open,
  onClose,
  expense,
  expenseTypes,
  currency,
  onOpenManageTypes,
}: ExpenseFormModalProps) {
  const isEdit = Boolean(expense);
  const formRef = useRef<HTMLFormElement>(null);
  const { showToast } = useToast();
  const createMutation = useCreateExpense();
  const updateMutation = useUpdateExpense();

  const typeOptions = useMemo(
    () =>
      expenseTypes.map((type) => ({
        label: type.name,
        value: type.id,
      })),
    [expenseTypes],
  );

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: {
      expenseDate: getTodayDateString(),
      description: '',
      amount: '',
      currency,
      expenseTypeId: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (expense) {
      reset({
        expenseDate: expense.expenseDate.slice(0, 10),
        description: expense.description,
        amount: String(expense.amount),
        currency: expense.currency ?? currency,
        expenseTypeId: expense.expenseTypeId ?? '',
      });
    } else {
      reset({
        expenseDate: getTodayDateString(),
        description: '',
        amount: '',
        currency,
        expenseTypeId: expenseTypes[0]?.id ?? '',
      });
    }
  }, [open, expense, expenseTypes, currency, reset]);

  const isPending =
    isSubmitting || createMutation.isPending || updateMutation.isPending;

  async function onSubmit(values: ExpenseFormValues) {
    const payload = {
      expenseDate: values.expenseDate.slice(0, 10),
      description: values.description.trim(),
      amount: Number(values.amount),
      currency: values.currency as SupportedCurrency,
      expenseTypeId: values.expenseTypeId,
    };

    try {
      if (expense) {
        await updateMutation.mutateAsync({ id: expense.id, input: payload });
        showToast('Expense updated', 'success');
      } else {
        await createMutation.mutateAsync(payload);
        showToast('Expense added', 'success');
      }
      onClose();
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not save expense',
        'error',
      );
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      disableClose={isPending}
      title={isEdit ? 'Edit expense' : 'Add expense'}
      description={
        isEdit
          ? 'Update the expense details below.'
          : 'Record a new expense. The date added is recorded automatically.'
      }
      size="md"
    >
      <form
        ref={formRef}
        onSubmit={handleSubmit(onSubmit, () => scrollToFirstError(formRef.current))}
        noValidate
        className="space-y-4"
      >
        <Controller
          name="expenseDate"
          control={control}
          render={({ field }) => (
            <DatePicker
              label="Date of expense"
              required
              isClearable={false}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              error={errors.expenseDate?.message}
              disabled={isPending}
            />
          )}
        />

        <Input
          label="Description"
          required
          placeholder="e.g. Grocery shopping, Uber ride"
          error={errors.description?.message}
          disabled={isPending}
          {...register('description')}
        />

        <div className="grid gap-3 sm:grid-cols-2">
          <Input
            label="Amount"
            type="number"
            step="0.01"
            min="0.01"
            inputMode="decimal"
            required
            placeholder="0.00"
            error={errors.amount?.message}
            disabled={isPending}
            {...register('amount')}
          />

          <Controller
            name="currency"
            control={control}
            render={({ field }) => (
              <Select
                label="Currency"
                required
                options={CURRENCY_OPTIONS.map((item) => ({
                  label: `${item.value} (${item.symbol})`,
                  value: item.value,
                }))}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                isSearchable
                error={errors.currency?.message}
                disabled={isPending}
              />
            )}
          />
        </div>

        <div className="space-y-2">
          <Controller
            name="expenseTypeId"
            control={control}
            render={({ field }) => (
              <Select
                label="Type of expense"
                required
                options={typeOptions}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                placeholder={
                  typeOptions.length > 0
                    ? 'Select expense type'
                    : 'No custom types yet — add one below'
                }
                isSearchable
                error={errors.expenseTypeId?.message}
                disabled={isPending}
              />
            )}
          />
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              leftIcon={<Tag size={14} />}
              onClick={onOpenManageTypes}
              disabled={isPending}
            >
              Add / remove expense types
            </Button>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button type="submit" loading={isPending}>
            {isEdit ? 'Save changes' : 'Add expense'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
