import { z } from 'zod';

export const taskStatusValues = ['todo', 'in_progress', 'done'] as const;

export const taskFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .max(180, 'Title must be 180 characters or fewer'),
  description: z
    .string()
    .trim()
    .max(2000, 'Description must be 2000 characters or fewer')
    .optional()
    .or(z.literal('')),
  status: z.enum(taskStatusValues),
  dueAt: z
    .string()
    .optional()
    .or(z.literal(''))
    .refine((value) => !value || !Number.isNaN(Date.parse(value)), {
      message: 'Please enter a valid due date',
    }),
});

export type TaskFormValues = z.infer<typeof taskFormSchema>;

