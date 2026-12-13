import { apiRequest } from '../../lib/api';
import type { UpdateSettingsInput, UserSettings } from '../../types/settings';

export const settingsKeys = {
  all: ['settings'] as const,
  detail: () => [...settingsKeys.all, 'detail'] as const,
};

export const getSettings = () => apiRequest<UserSettings>('/settings');

export const updateSettings = (input: UpdateSettingsInput) =>
  apiRequest<UserSettings>('/settings', {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
