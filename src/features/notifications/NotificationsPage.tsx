import { useState } from 'react';
import { Link } from 'react-router';
import { Bell, Check, CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Select,
  Spinner,
  useToast,
} from '../../components/common';
import type { NotificationItem, NotificationType } from '../../types/notification';
import {
  useCheckDueReminders,
  useDeleteNotification,
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from './useNotifications';

const typeLabel: Record<NotificationType, string> = {
  TASK_DUE_REMINDER: 'Reminder',
};

const filterOptions = [
  { label: 'All notifications', value: 'all' },
  { label: 'Unread only', value: 'unread' },
];

function formatDateTime(value: string): string {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(parsed);
}

export function NotificationsPage() {
  const { showToast } = useToast();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [notificationToDelete, setNotificationToDelete] =
    useState<NotificationItem | null>(null);

  const unreadOnly = filter === 'unread';
  const notificationsQuery = useNotifications(unreadOnly);
  const checkMutation = useCheckDueReminders();
  const markReadMutation = useMarkNotificationRead();
  const markAllReadMutation = useMarkAllNotificationsRead();
  const deleteMutation = useDeleteNotification();

  const items = notificationsQuery.data ?? [];
  const hasUnread = items.some((item) => !item.isRead);

  async function handleCheckDue() {
    try {
      const created = await checkMutation.mutateAsync();
      showToast(
        created.length > 0
          ? `Found ${created.length} new due reminder${created.length === 1 ? '' : 's'}`
          : 'No new due reminders found',
        'info',
      );
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not check due tasks',
        'error',
      );
    }
  }

  async function handleMarkAllRead() {
    try {
      const result = await markAllReadMutation.mutateAsync();
      showToast(`Marked ${result.updated} notification(s) as read`, 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not mark all as read',
        'error',
      );
    }
  }

  async function handleMarkRead(item: NotificationItem) {
    try {
      await markReadMutation.mutateAsync(item.id);
      showToast('Marked as read', 'success');
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not mark as read',
        'error',
      );
    }
  }

  async function handleConfirmDelete() {
    if (!notificationToDelete) return;
    try {
      await deleteMutation.mutateAsync(notificationToDelete.id);
      showToast('Notification deleted', 'success');
      setNotificationToDelete(null);
    } catch (error) {
      showToast(
        error instanceof Error ? error.message : 'Could not delete notification',
        'error',
      );
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notifications</h1>
          <p className="mt-1 text-sm text-text-muted">
            Reminders and workspace alerts in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            loading={checkMutation.isPending}
            onClick={() => void handleCheckDue()}
            leftIcon={<RefreshCw size={14} />}
          >
            Check due tasks
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!hasUnread}
            loading={markAllReadMutation.isPending}
            onClick={() => void handleMarkAllRead()}
            leftIcon={<CheckCheck size={14} />}
          >
            Mark all read
          </Button>
        </div>
      </div>

      <section className="rounded-2xl border border-border bg-surface-card p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="w-48">
            <Select
              aria-label="Filter notifications"
              options={filterOptions}
              value={filter}
              onChange={(value) => setFilter(value as 'all' | 'unread')}
            />
          </div>
          <span className="text-xs text-text-muted">{items.length} items</span>
        </div>

        {notificationsQuery.isLoading && (
          <Spinner label="Loading notifications..." />
        )}
        {notificationsQuery.isError && (
          <ErrorState
            message={`Could not load notifications: ${notificationsQuery.error.message}`}
            onRetry={() => void notificationsQuery.refetch()}
          />
        )}
        {!notificationsQuery.isLoading &&
          !notificationsQuery.isError &&
          items.length === 0 && (
            <EmptyState
              icon={<Bell size={24} />}
              title={unreadOnly ? 'No unread notifications' : 'No notifications yet'}
              description="Task due reminders and alerts will appear here."
            />
          )}

        {!notificationsQuery.isLoading &&
          !notificationsQuery.isError &&
          items.length > 0 && (
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0 ${
                    item.isRead ? 'opacity-75' : ''
                  }`}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!item.isRead && (
                        <span
                          className="h-2 w-2 rounded-full bg-primary"
                          aria-label="Unread"
                        />
                      )}
                      <span className="rounded-full border border-border bg-surface-hover px-2 py-0.5 text-[11px] font-medium text-text-secondary">
                        {typeLabel[item.type] ?? item.type}
                      </span>
                      <p className="font-medium text-text">{item.title}</p>
                    </div>

                    <p className="text-sm text-text-secondary">{item.message}</p>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-text-muted">
                      <span>{formatDateTime(item.createdAt)}</span>
                      {item.taskId && (
                        <Link
                          to={`/tasks/${item.taskId}/edit`}
                          className="font-medium text-primary-soft hover:text-primary-subtle"
                        >
                          Open task
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {!item.isRead && (
                      <Button
                        variant="ghost"
                        size="sm"
                        loading={
                          markReadMutation.isPending &&
                          markReadMutation.variables === item.id
                        }
                        onClick={() => void handleMarkRead(item)}
                        aria-label={`Mark "${item.title}" as read`}
                      >
                        <Check size={15} />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setNotificationToDelete(item)}
                      aria-label={`Delete "${item.title}"`}
                      className="text-text-muted hover:bg-rose-500/10 hover:text-rose-500 dark:hover:text-rose-300"
                    >
                      <Trash2 size={15} />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
      </section>

      <ConfirmDialog
        open={Boolean(notificationToDelete)}
        title="Delete notification"
        message={
          notificationToDelete
            ? `Delete "${notificationToDelete.title}"? This can't be undone.`
            : ''
        }
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setNotificationToDelete(null)}
      />
    </div>
  );
}
