import { apiRequest } from '../../lib/api';

// Keep empty until the backend reminders endpoint is created.
export const REMINDERS_URL = '';

export interface Reminder {
  id: string;
  title: string;
  remindAt: string;
  acknowledged: boolean;
}

export const reminderKeys = {
  all: ['reminders'] as const,
};

export const isRemindersConfigured = Boolean(REMINDERS_URL);

export const getReminders = () => apiRequest<Reminder[]>(REMINDERS_URL);

