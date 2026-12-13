import { apiRequest } from '../../lib/api';
import type {
  CreateExpenseInput,
  CreateExpenseTypeInput,
  Expense,
  ExpenseListParams,
  ExpenseType,
  UpdateExpenseInput,
} from '../../types/expense';

export const expenseKeys = {
  all: ['expenses'] as const,
  lists: () => [...expenseKeys.all, 'list'] as const,
  list: (params: ExpenseListParams) => [...expenseKeys.lists(), params] as const,
  detail: (id: string) => [...expenseKeys.all, 'detail', id] as const,
};

export const expenseTypeKeys = {
  all: ['expense-types'] as const,
  lists: () => [...expenseTypeKeys.all, 'list'] as const,
};

export function getExpenses(params: ExpenseListParams = {}) {
  const searchParams = new URLSearchParams();
  if (params.period) searchParams.set('period', params.period);
  if (params.expenseTypeId) searchParams.set('expenseTypeId', params.expenseTypeId);
  if (params.search?.trim()) searchParams.set('search', params.search.trim());
  const query = searchParams.toString();
  return apiRequest<Expense[]>(query ? `/expenses?${query}` : '/expenses');
}

export const createExpense = (input: CreateExpenseInput) =>
  apiRequest<Expense>('/expenses', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const updateExpense = (id: string, input: UpdateExpenseInput) =>
  apiRequest<Expense>(`/expenses/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });

export const deleteExpense = (id: string) =>
  apiRequest<void>(`/expenses/${id}`, { method: 'DELETE' });

export const getExpenseTypes = () => apiRequest<ExpenseType[]>('/expenses/types');

export const createExpenseType = (input: CreateExpenseTypeInput) =>
  apiRequest<ExpenseType>('/expenses/types', {
    method: 'POST',
    body: JSON.stringify(input),
  });

export const deleteExpenseType = (id: string) =>
  apiRequest<void>(`/expenses/types/${id}`, { method: 'DELETE' });
