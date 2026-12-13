import type { SupportedCurrency } from './settings';

export type ExpensePeriod = 'month' | 'last_month' | 'year' | 'day' | 'all';

export interface ExpenseType {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
}

export interface Expense {
  id: string;
  userId: string;
  expenseTypeId: string | null;
  expenseType?: ExpenseType | null;
  typeName: string;
  description: string;
  amount: number;
  currency: SupportedCurrency;
  convertedAmount?: number;
  displayCurrency?: string;
  expenseDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseListParams {
  period?: ExpensePeriod;
  expenseTypeId?: string;
  search?: string;
}

export interface CreateExpenseInput {
  expenseDate: string;
  description: string;
  amount: number;
  currency?: SupportedCurrency;
  expenseTypeId: string;
}

export interface UpdateExpenseInput {
  expenseDate?: string;
  description?: string;
  amount?: number;
  currency?: SupportedCurrency;
  expenseTypeId?: string;
}

export interface CreateExpenseTypeInput {
  name: string;
}
