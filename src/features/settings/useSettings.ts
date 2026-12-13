import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateSettingsInput } from '../../types/settings';
import { expenseKeys } from '../expenses/expenses.api';
import { getSettings, settingsKeys, updateSettings } from './settings.api';
import { DEFAULT_CURRENCY } from './currency.utils';

export function useSettings() {
  return useQuery({
    queryKey: settingsKeys.detail(),
    queryFn: getSettings,
  });
}

export function useCurrency(): string {
  const { data } = useSettings();
  return data?.currency ?? DEFAULT_CURRENCY;
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateSettingsInput) => updateSettings(input),
    onSuccess: (updated) => {
      queryClient.setQueryData(settingsKeys.detail(), updated);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: settingsKeys.all }),
        queryClient.invalidateQueries({ queryKey: expenseKeys.all }),
      ]);
    },
  });
}
