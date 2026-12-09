import { apiRequest, buildQueryString } from '../../lib/api';
import type {
  MarkAllReadResponse,
  NotificationItem,
  UnreadCountResponse,
} from '../../types/notification';

export const notificationKeys = {
  all: ['notifications'] as const,
  list: (unreadOnly: boolean) =>
    [...notificationKeys.all, 'list', { unreadOnly }] as const,
  unreadCount: () => [...notificationKeys.all, 'unread-count'] as const,
};

export const getNotifications = (unreadOnly = false) =>
  apiRequest<NotificationItem[]>(
    `/reminders${buildQueryString({ unreadOnly: unreadOnly ? 'true' : undefined })}`,
  );

export const getUnreadNotificationCount = () =>
  apiRequest<UnreadCountResponse>('/reminders/unread-count');

export const checkDueReminders = () =>
  apiRequest<NotificationItem[]>('/reminders/check', { method: 'POST' });

export const markNotificationAsRead = (id: string) =>
  apiRequest<NotificationItem>(`/reminders/${id}/read`, { method: 'PATCH' });

export const markAllNotificationsAsRead = () =>
  apiRequest<MarkAllReadResponse>('/reminders/read-all', { method: 'POST' });

export const deleteNotification = (id: string) =>
  apiRequest<void>(`/reminders/${id}`, { method: 'DELETE' });

