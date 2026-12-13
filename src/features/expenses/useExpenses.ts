import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type {
  CreateExpenseInput,
  CreateExpenseTypeInput,
  ExpenseListParams,
  UpdateExpenseInput,
} from '../../types/expense';
import {
  createExpense,
  createExpenseType,
  deleteExpense,
  deleteExpenseType,
  expenseKeys,
  expenseTypeKeys,
  getExpenses,
  getExpenseTypes,
  updateExpense,
} from './expenses.api';

export function useExpenses(params: ExpenseListParams) {
  return useQuery({
    queryKey: expenseKeys.list(params),
    queryFn: () => getExpenses(params),
    placeholderData: keepPreviousData,
  });
}

export function useExpenseTypes() {
  return useQuery({
    queryKey: expenseTypeKeys.lists(),
    queryFn: getExpenseTypes,
  });
}

export function useCreateExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateExpenseInput) => createExpense(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: expenseKeys.all }),
  });
}

export function useUpdateExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateExpenseInput }) =>
      updateExpense(id, input),
    onSuccess: (_data, variables) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: expenseKeys.all }),
        queryClient.invalidateQueries({
          queryKey: expenseKeys.detail(variables.id),
        }),
      ]),
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteExpense(id),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: expenseKeys.all }),
  });
}

export function useCreateExpenseType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateExpenseTypeInput) => createExpenseType(input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: expenseTypeKeys.all }),
  });
}

export function useDeleteExpenseType() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteExpenseType(id),
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: expenseTypeKeys.all }),
        queryClient.invalidateQueries({ queryKey: expenseKeys.all }),
      ]),
  });
}
