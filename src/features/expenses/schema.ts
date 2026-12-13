import { z } from 'zod';

export const expenseFormSchema = z.object({
  expenseDate: z
    .string()
    .trim()
    .min(1, 'Expense date is required')
    .refine(
      (value) => !Number.isNaN(new Date(value).getTime()),
      'Enter a valid date',
    ),
  description: z
    .string()
    .trim()
    .min(1, 'Description is required')
    .max(500, 'Description must be 500 characters or less'),
  amount: z
    .string()
    .trim()
    .min(1, 'Amount is required')
    .refine((value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed > 0;
    }, 'Amount must be greater than 0'),
  currency: z.string().trim().min(1, 'Currency is required'),
  expenseTypeId: z.string().trim().min(1, 'Expense type is required'),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;

export const expenseTypeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Type name is required')
    .max(80, 'Type name must be 80 characters or less'),
});

export type ExpenseTypeFormValues = z.infer<typeof expenseTypeSchema>;
